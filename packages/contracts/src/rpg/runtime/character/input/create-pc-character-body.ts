import { z } from 'zod'

import { systemRulesetIdSchema } from '../../../primitives/ruleset'
import {
  characterBuilderDraftSchema,
  type CharacterBuilderDraft,
} from '../../character-builder/draft/draft'
import { createCharacterInputSchema, type CreateCharacterInput } from './create-input'

// ---------------------------------------------------------------------------
// POST /api/characters body — builder draft (server-finalized) or import snapshot.
// ---------------------------------------------------------------------------

export const createPcCharacterFromBuilderDraftBodySchema = z.object({
  rulesetId: systemRulesetIdSchema,
  draft: characterBuilderDraftSchema,
})

export type CreatePcCharacterFromBuilderDraftBody = z.infer<
  typeof createPcCharacterFromBuilderDraftBodySchema
>

export const createPcCharacterBodySchema = z.union([
  createPcCharacterFromBuilderDraftBodySchema,
  createCharacterInputSchema,
])

export type CreatePcCharacterBody = z.infer<typeof createPcCharacterBodySchema>

export type ParsedCreatePcCharacterBody =
  | {
      kind: 'builder_draft'
      rulesetId: CreatePcCharacterFromBuilderDraftBody['rulesetId']
      draft: CharacterBuilderDraft
    }
  | { kind: 'import_snapshot'; input: CreateCharacterInput }

export function parseCreatePcCharacterBody(body: unknown): ParsedCreatePcCharacterBody {
  const builderResult = createPcCharacterFromBuilderDraftBodySchema.safeParse(body)
  if (builderResult.success) {
    return {
      kind: 'builder_draft',
      rulesetId: builderResult.data.rulesetId,
      draft: builderResult.data.draft,
    }
  }

  const snapshotResult = createCharacterInputSchema.safeParse(body)
  if (snapshotResult.success) {
    return { kind: 'import_snapshot', input: snapshotResult.data }
  }

  throw builderResult.error
}
