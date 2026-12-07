import type {
  Ability,
  CharacterMediaPatchInput,
  CharacterVitalPatch,
  CharacterVitalState,
  ContentDeletionResult,
  PcCharacter,
} from '@rpg/contracts'
import type { ParsedCreatePcCharacterBody } from '@rpg/contracts'
import { applyCharacterVitalTransitionMetadata } from '@rpg/contracts'

import { executeCharacterDeleteCascadeForUser } from '../campaign/participation/execute-character-delete-cascade.lib'
import { resolveCrossCampaignCharacterRelationshipBlockers } from '../character-relationships'
import { assertStandalonePcCreateRestrictions } from './assert-standalone-pc-create'
import { finalizePcCharacterDraftForPersist } from './lib/finalize-pc-character-draft.lib'
import { resolveStandalonePcBuildContext } from './lib/resolve-standalone-pc-build-context.lib'
import { updateCharacterMediaRecord } from './lib/update-character-media.lib'
import {
  createPcRecord,
  findCharacterVital,
  findPcForUser,
  listPcsForUser,
  updateCharacterAbilityScoreRecord,
  updateCharacterVitalRecord,
} from './character.repository'

export async function createCharacter(
  body: ParsedCreatePcCharacterBody,
  userId: string,
): Promise<PcCharacter> {
  const input =
    body.kind === 'import_snapshot'
      ? body.input
      : finalizePcCharacterDraftForPersist(
          body.draft,
          resolveStandalonePcBuildContext(body.rulesetId),
        )

  assertStandalonePcCreateRestrictions(input)
  return createPcRecord(input, userId)
}

export async function listCharactersForUser(userId: string): Promise<PcCharacter[]> {
  return listPcsForUser(userId)
}

export async function findCharacterForUser(
  characterId: string,
  userId: string,
): Promise<PcCharacter | null> {
  return findPcForUser(characterId, userId)
}

export async function deleteCharacterForUser(
  characterId: string,
  userId: string,
): Promise<ContentDeletionResult | { status: 'not_found' }> {
  const blockers = await resolveCrossCampaignCharacterRelationshipBlockers(characterId)
  if (blockers.length > 0) {
    return { status: 'blocked', blockers }
  }

  const deleted = await executeCharacterDeleteCascadeForUser(characterId, userId)
  if (deleted === 'not_found') {
    return { status: 'not_found' }
  }

  return { status: 'deleted' }
}

type UpdateCharacterVitalOptions = {
  timestamp: string
}

export async function updateCharacterAbilityScore(
  characterId: string,
  ability: Ability,
  score: number,
): Promise<boolean> {
  return updateCharacterAbilityScoreRecord(characterId, ability, score)
}

export async function updateCharacterVital(
  characterId: string,
  patch: CharacterVitalPatch,
  { timestamp }: UpdateCharacterVitalOptions,
): Promise<CharacterVitalState | null> {
  const current = await findCharacterVital(characterId)
  if (!current) return null

  const nextVital = applyCharacterVitalTransitionMetadata({
    current,
    patch,
    timestamp,
  })

  const updated = await updateCharacterVitalRecord(characterId, nextVital)
  return updated ? nextVital : null
}

export async function patchCharacterMediaForUser(
  characterId: string,
  userId: string,
  patch: CharacterMediaPatchInput,
): Promise<
  PcCharacter | 'not_found' | 'stale_revision' | 'validation_failed' | 'asset_unavailable'
> {
  const character = await findPcForUser(characterId, userId)
  if (!character) {
    return 'not_found'
  }

  const result = await updateCharacterMediaRecord({
    characterId,
    scope: { kind: 'user-pc', userId },
    patch,
  })

  if (!result.ok) {
    return result.reason
  }

  const updated = await findPcForUser(characterId, userId)
  return updated ?? 'not_found'
}
