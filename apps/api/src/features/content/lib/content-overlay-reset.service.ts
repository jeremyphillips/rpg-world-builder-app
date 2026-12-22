import {
  applyStoredOverlay,
  CHARACTER_EQUIPMENT_INVENTORY_BUCKETS,
  characterContentReferenceMatch,
  CLASS_CHARACTER_REFERENCE,
  contentStatusToValidationIntent,
  emptyContentMediaSchema,
  FEAT_CHARACTER_REFERENCE,
  overlayVersionPredicate,
  parseStoredOverlayInput,
  patchDocumentMissingGeneration,
  resolveOverlayResetCandidateIds,
  serializeMediaScopeKey,
  SKILL_PROFICIENCY_CHARACTER_REFERENCE,
  SPECIES_CHARACTER_REFERENCE,
  SPELL_CHARACTER_REFERENCE,
  SUBCLASS_CHARACTER_REFERENCE,
  type CharacterContentReferenceDescriptor,
  type ContentOverlayResetAvailability,
  type ContentUsageBlocker,
  type SystemOverlayParticipantId,
} from '@rpg/contracts'
import type { ClientSession } from 'mongoose'

import { HttpError } from '../../../lib/http-error'
import { findCampaignById, listParticipationCharacterIdsForCampaign } from '../../campaign'
import { CharacterModel } from '../../character'
import { areMongoTransactionsEnabled, runInTransaction } from '../../../lib/mongo-transaction'
import { findMediaReferencesForSubject, reconcileReferencesWithSession } from '../../media'
import { resolveContentListForCampaign } from '../content.service'
import { isCatalogMediaContentType } from './apply-content-catalog-media.lib'
import type { ContentWriteConfig, WriteEntityBase } from './content-write-config'
import { loadSystemContent } from './content-type-config'
import {
  characterHitToUsageBlocker,
  characterRowReferencesCandidateId,
  collectCharacterRowReferences,
  type CharacterContentUsageHit,
} from './content-usage/reference-sources/characters-extract'
import {
  runContentOverlayResetAfterBlockerCheckHook,
  runContentOverlayResetPostCommitScanHook,
} from './content-overlay-reset-test-hook'
import { contentEntityBody, overlayPolicyForValidationIntent } from './resolve-system-overlay.lib'

const HOMEBREW_OVERLAY_RESET_MESSAGE = 'Homebrew content does not support customization overlays.'
const NON_PARTICIPANT_OVERLAY_RESET_MESSAGE =
  'This content type does not support customization overlays.'

type OverlayPatchDocument = {
  generation?: string
  patch: unknown
}

const PARTICIPANT_ENTITY_REFERENCE: Record<
  SystemOverlayParticipantId,
  CharacterContentReferenceDescriptor | 'equipment' | null
> = {
  monsters: null,
  species: SPECIES_CHARACTER_REFERENCE,
  classes: CLASS_CHARACTER_REFERENCE,
  subclasses: SUBCLASS_CHARACTER_REFERENCE,
  spells: SPELL_CHARACTER_REFERENCE,
  equipment: 'equipment',
  feats: FEAT_CHARACTER_REFERENCE,
  'skill-proficiencies': SKILL_PROFICIENCY_CHARACTER_REFERENCE,
}

function assertOverlayParticipant<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
): SystemOverlayParticipantId {
  const participantId = config.readConfig.overlayParticipantId
  if (!participantId) {
    throw new HttpError(400, 'bad_request', NON_PARTICIPANT_OVERLAY_RESET_MESSAGE)
  }
  return participantId
}

function assertSystemCatalogRow(record: WriteEntityBase): void {
  if (record.catalogLayer === 'homebrew') {
    throw new HttpError(400, 'bad_request', HOMEBREW_OVERLAY_RESET_MESSAGE)
  }
}

async function resolveOverlayResetEntity<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
): Promise<{
  campaign: NonNullable<Awaited<ReturnType<typeof findCampaignById>>>
  entity: T
}> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const { items: catalog, overlayFailures } = await resolveContentListForCampaign(
    config.readConfig,
    campaignId,
  )
  const existing = catalog.find((record) => record.id === entityId)
  if (existing) {
    if (existing.catalogLayer === 'homebrew' && existing.campaignId !== campaignId) {
      throw new HttpError(403, 'forbidden', 'Cannot edit homebrew from another campaign.')
    }
    return { campaign, entity: existing as T }
  }

  const hasOverlayFailure = overlayFailures.some((failure) => failure.targetId === entityId)
  if (!hasOverlayFailure) {
    throw new HttpError(404, 'not_found', 'Content record not found.')
  }

  const seed = loadSystemContent(config.readConfig, campaign.rulesetId).find(
    (row) => row.id === entityId,
  )
  if (!seed) {
    throw new HttpError(404, 'not_found', 'Content record not found.')
  }

  return { campaign, entity: seed as T }
}

function entityReferenceValue(
  descriptor: CharacterContentReferenceDescriptor,
  entity: { id: string; slug: string },
): string {
  return descriptor.matchKey === 'slug' ? entity.slug : entity.id
}

function buildEntityReferenceFilter(input: {
  participantId: SystemOverlayParticipantId
  entity: { id: string; slug: string }
}): Record<string, unknown> | null {
  const reference = PARTICIPANT_ENTITY_REFERENCE[input.participantId]
  if (reference === null) {
    return null
  }
  if (reference === 'equipment') {
    return {
      $or: CHARACTER_EQUIPMENT_INVENTORY_BUCKETS.map((bucket) => ({
        [`equipment.${bucket}.equipmentId`]: input.entity.id,
      })),
    }
  }
  return characterContentReferenceMatch(reference, entityReferenceValue(reference, input.entity))
}

function resolveIdentityConflictExcludeIds(
  seedBody: Record<string, unknown>,
  patch: unknown,
  policy: ReturnType<typeof overlayPolicyForValidationIntent>,
): readonly string[] {
  const parsed = parseStoredOverlayInput(patch ?? null)
  if (!parsed.ok || !parsed.overlay) {
    return []
  }
  const applied = applyStoredOverlay(seedBody, parsed.overlay, policy)
  if (!applied.ok) {
    return []
  }
  return applied.result.diagnostics.identityConflicts
}

async function seedBodyForSystemEntity<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  rulesetId: string,
  entityId: string,
): Promise<Record<string, unknown>> {
  const seed = loadSystemContent(config.readConfig, rulesetId as 'srd-cc-5.2.1').find(
    (row) => row.id === entityId,
  )
  if (!seed) {
    throw new HttpError(404, 'not_found', 'Content record not found.')
  }
  return contentEntityBody(seed as unknown as Record<string, unknown>)
}

function resolveCandidateIdsForPatch(input: {
  seedBody: Record<string, unknown>
  patch: unknown
  participantId: SystemOverlayParticipantId
  status: WriteEntityBase['status']
}): readonly string[] {
  const policy = overlayPolicyForValidationIntent(
    input.participantId,
    contentStatusToValidationIntent(input.status),
  )
  const excludeIds = resolveIdentityConflictExcludeIds(input.seedBody, input.patch, policy)
  return resolveOverlayResetCandidateIds({ patch: input.patch, excludeIds })
}

async function resolveOverlayResetCharacterBlockers(input: {
  campaignId: string
  entity: { id: string; slug: string }
  participantId: SystemOverlayParticipantId
  candidateIds: readonly string[]
}): Promise<ContentUsageBlocker[]> {
  if (input.candidateIds.length === 0) {
    return []
  }

  const entityFilter = buildEntityReferenceFilter({
    participantId: input.participantId,
    entity: input.entity,
  })
  if (!entityFilter) {
    return []
  }

  const characterIds = await listParticipationCharacterIdsForCampaign(input.campaignId)
  if (characterIds.length === 0) {
    return []
  }

  const rowReferenceFilter = {
    $or: [
      { 'species.heritageId': { $in: [...input.candidateIds] } },
      { 'sources.grantId': { $in: [...input.candidateIds] } },
      { 'sources.grantRowId': { $in: [...input.candidateIds] } },
    ],
  }

  const hits = await CharacterModel.find({
    _id: { $in: characterIds },
    $and: [entityFilter, rowReferenceFilter],
  })
    .select({ _id: 1, name: 1, characterType: 1, species: 1, sources: 1 })
    .lean<CharacterContentUsageHit[]>()

  const candidateSet = new Set(input.candidateIds)
  return hits
    .filter((hit) =>
      characterRowReferencesCandidateId(collectCharacterRowReferences(hit), candidateSet),
    )
    .map((hit) => characterHitToUsageBlocker(hit, input.campaignId))
}

function buildContentMediaSubject(entityId: string, campaignId: string) {
  const scopeKey = serializeMediaScopeKey({ kind: 'campaign-content', campaignId })
  return {
    kind: 'content' as const,
    id: entityId,
    scopeKey,
  }
}

async function overlayMediaLedgerHasReferences(
  config: ContentWriteConfig<WriteEntityBase>,
  campaignId: string,
  entityId: string,
): Promise<boolean> {
  if (!isCatalogMediaContentType(config.typeName)) {
    return false
  }
  const subject = buildContentMediaSubject(entityId, campaignId)
  const refs = await findMediaReferencesForSubject(subject)
  return refs.length > 0
}

async function releaseOverlayMediaLedgerReferences(
  config: ContentWriteConfig<WriteEntityBase>,
  campaignId: string,
  entityId: string,
  session: ClientSession,
): Promise<void> {
  if (!isCatalogMediaContentType(config.typeName)) {
    return
  }
  const subject = buildContentMediaSubject(entityId, campaignId)
  const previousRefs = await findMediaReferencesForSubject(subject)
  if (previousRefs.length === 0) {
    return
  }
  const previousAssetIds = previousRefs.map((ref) => ref.assetId)
  await reconcileReferencesWithSession(
    {
      subject,
      previousAssetIds,
      nextAssetIds: [],
      proposedMedia: emptyContentMediaSchema,
    },
    session,
  )
}

async function loadOverlayPatchDocument<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
): Promise<OverlayPatchDocument | null> {
  if (!config.patchModel) {
    throw new HttpError(400, 'not_patchable', 'This content type does not support system patches.')
  }
  return config.patchModel
    .findOne({ campaignId, targetId: entityId })
    .lean<OverlayPatchDocument | null>()
}

async function resolveResetBlockersForLivePatch<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  input: {
    campaignId: string
    campaignRulesetId: string
    entity: T
    participantId: SystemOverlayParticipantId
    patch: unknown
  },
): Promise<ContentUsageBlocker[]> {
  const seedBody = await seedBodyForSystemEntity(config, input.campaignRulesetId, input.entity.id)
  const candidateIds = resolveCandidateIdsForPatch({
    seedBody,
    patch: input.patch,
    participantId: input.participantId,
    status: input.entity.status,
  })
  return resolveOverlayResetCharacterBlockers({
    campaignId: input.campaignId,
    entity: input.entity,
    participantId: input.participantId,
    candidateIds,
  })
}

function assertPatchGenerationPresent(document: OverlayPatchDocument): void {
  if (patchDocumentMissingGeneration(document.generation)) {
    throw new HttpError(
      409,
      'overlay_generation_missing',
      'Campaign overlay generation is missing; backfill required before reset.',
    )
  }
}

export async function getContentOverlayResetAvailability<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
): Promise<ContentOverlayResetAvailability> {
  const participantId = assertOverlayParticipant(config)
  const { campaign, entity } = await resolveOverlayResetEntity(config, campaignId, entityId)
  assertSystemCatalogRow(entity)

  const patchDoc = await loadOverlayPatchDocument(config, campaignId, entityId)
  if (!patchDoc) {
    return { status: 'allowed' }
  }

  assertPatchGenerationPresent(patchDoc)

  const blockers = await resolveResetBlockersForLivePatch(config, {
    campaignId,
    campaignRulesetId: campaign.rulesetId,
    entity,
    participantId,
    patch: patchDoc.patch,
  })
  if (blockers.length > 0) {
    return { status: 'blocked', blockers }
  }
  return { status: 'allowed' }
}

function buildSeedFallbackEntity<T extends WriteEntityBase>(
  entity: T,
  seedBody: Record<string, unknown>,
): T {
  return {
    ...(entity as Record<string, unknown>),
    ...seedBody,
    overlayVersion: null,
    seedRowIdsByPath: undefined,
    overlayReadDiagnostics: undefined,
    customization: undefined,
  } as unknown as T
}

export async function resetContentOverlay<T extends WriteEntityBase>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
  expectedOverlayVersion: string | null,
): Promise<{
  entity: T
  seedFallbackEntity: T
  postResetReferences: ContentUsageBlocker[]
  postResetReferenceScanFailed?: true
}> {
  const participantId = assertOverlayParticipant(config)
  const { campaign, entity } = await resolveOverlayResetEntity(config, campaignId, entityId)
  assertSystemCatalogRow(entity)

  const patchModel = config.patchModel
  if (!patchModel) {
    throw new HttpError(400, 'not_patchable', 'This content type does not support system patches.')
  }

  const seedBody = await seedBodyForSystemEntity(config, campaign.rulesetId, entity.id)
  const seedFallbackEntity = buildSeedFallbackEntity(entity, seedBody)

  const initialPatchDoc = await loadOverlayPatchDocument(config, campaignId, entityId)
  if (!initialPatchDoc) {
    if (expectedOverlayVersion === null) {
      return { entity, seedFallbackEntity, postResetReferences: [] }
    }
    throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
  }

  assertPatchGenerationPresent(initialPatchDoc)
  const candidateIds = resolveCandidateIdsForPatch({
    seedBody,
    patch: initialPatchDoc.patch,
    participantId,
    status: entity.status,
  })

  const needsMediaRelease = await overlayMediaLedgerHasReferences(config, campaignId, entityId)
  if (needsMediaRelease && !areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Content overlay reset requires MongoDB transactions when media is attached.',
    )
  }

  const deleteFilter = overlayVersionPredicate(campaignId, entityId, expectedOverlayVersion)

  const performReset = async (session?: ClientSession) => {
    const liveDoc = (await patchModel.collection.findOne(
      deleteFilter,
      session ? { session } : {},
    )) as OverlayPatchDocument | null

    if (!liveDoc) {
      if (expectedOverlayVersion === null) {
        const stillExists = await patchModel.collection.findOne(
          { campaignId, targetId: entityId },
          session ? { session } : {},
        )
        if (!stillExists) {
          return
        }
      }
      throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
    }

    assertPatchGenerationPresent(liveDoc)

    const blockers = await resolveResetBlockersForLivePatch(config, {
      campaignId,
      campaignRulesetId: campaign.rulesetId,
      entity,
      participantId,
      patch: liveDoc.patch,
    })
    if (blockers.length > 0) {
      throw new HttpError(409, 'reset_blocked', 'Campaign overlay reset is blocked.', {
        blockers,
      })
    }

    await runContentOverlayResetAfterBlockerCheckHook()

    if (needsMediaRelease) {
      if (!session) {
        throw new HttpError(
          503,
          'transactions_unavailable',
          'Content overlay reset requires MongoDB transactions when media is attached.',
        )
      }
      await releaseOverlayMediaLedgerReferences(config, campaignId, entityId, session)
    }

    const deleteResult = await patchModel.collection.deleteOne(
      deleteFilter,
      session ? { session } : {},
    )
    if (deleteResult.deletedCount !== 1) {
      throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
    }
  }

  if (areMongoTransactionsEnabled()) {
    await runInTransaction((session) => performReset(session))
  } else {
    await performReset()
  }

  let postResetReferences: ContentUsageBlocker[] = []
  let postResetReferenceScanFailed: true | undefined
  try {
    await runContentOverlayResetPostCommitScanHook()
    postResetReferences = await resolveOverlayResetCharacterBlockers({
      campaignId,
      entity,
      participantId,
      candidateIds,
    })
  } catch (error) {
    postResetReferenceScanFailed = true
    console.error('Post-commit overlay reset reference scan failed.', error)
  }

  const { items } = await resolveContentListForCampaign(config.readConfig, campaignId)
  const resetEntity = items.find((row) => row.id === entityId) ?? entity

  return {
    entity: resetEntity as T,
    seedFallbackEntity,
    postResetReferences,
    ...(postResetReferenceScanFailed ? { postResetReferenceScanFailed } : {}),
  }
}
