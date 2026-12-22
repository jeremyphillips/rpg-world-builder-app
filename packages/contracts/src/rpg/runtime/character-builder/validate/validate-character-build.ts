import { characterBuilderValidationMessages } from '../messages/character-builder-messages'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import type { CharacterBuildEngineOptions } from '../engine-options'
import {
  resolveCharacterBuild,
  resolutionChoiceSets,
  type CharacterBuildResolution,
} from '../resolution/resolve-character-build'
import type { CharacterBuilderStepId } from '../../../character-builder/step-ids'
import { isChoiceStep, resolveEffectiveBuilderSteps } from '../steps'
import { characterRelationshipDraftEdgesSchema } from '../../character-relationships/draft'
import { resolvePlayableBuilderContent } from '../preview/resolve-playable-builder-content'
import { canWriteCharacterRelationships } from '../context'

import { validationIssue } from './issue'
import type {
  CharacterBuildValidationIssue,
  CharacterBuildValidationPhase,
  CharacterBuildValidationResult,
} from './types'
import { validateChoiceSetsForStep, validateOrphanChoiceSelections } from './validate-choice-sets'
import { validateEquipment } from './validate-equipment'
import { validateEquipmentPurchases } from './validate-equipment-purchases'
import { validateGrantedSpellReferences } from './validate-granted-spells'
import { resolveBuilderStandardArray } from '../ability/resolve-builder-standard-array'
import {
  validateAbilities,
  validateClass,
  validateIdentity,
  validateSpecies,
} from './validate-step-fields'
import { resolveCharacterBuildCompleteness } from '../engine-options'

const STEP_VALIDATORS: Record<
  CharacterBuilderStepId,
  (
    draft: CharacterBuilderDraft,
    context: CharacterBuildContext,
    choiceSets: readonly ChoiceSet[],
  ) => CharacterBuildValidationIssue[]
> = {
  identity: (draft, _context, _choiceSets) => validateIdentity(draft),
  connections: (draft, context) => {
    if (!canWriteCharacterRelationships(context) && draft.relationshipEdges.length > 0) {
      return [
        validationIssue(
          'connections_unauthorized',
          'This build cannot author campaign relationships.',
          { path: 'relationshipEdges', stepId: 'connections' },
        ),
      ]
    }

    const parsed = characterRelationshipDraftEdgesSchema.safeParse(draft.relationshipEdges)
    if (!parsed.success) {
      return [
        validationIssue('connections_invalid', 'Remove duplicate or invalid relationship edges.', {
          path: 'relationshipEdges',
          stepId: 'connections',
        }),
      ]
    }

    const organizationIds = parsed.data
      .filter((edge) => edge.kind === 'organizationMembership')
      .map((edge) => edge.organizationId)
    if (new Set(organizationIds).size !== organizationIds.length) {
      return [
        validationIssue('connections_invalid', 'Remove duplicate or invalid relationship edges.', {
          path: 'relationshipEdges',
          stepId: 'connections',
        }),
      ]
    }

    const availableOrganizationIds = new Set(
      resolvePlayableBuilderContent(context).organizations.map(({ id }) => id),
    )
    return parsed.data
      .filter((edge) => edge.kind === 'organizationMembership')
      .filter(({ organizationId }) => !availableOrganizationIds.has(organizationId))
      .map(({ organizationId }) =>
        validationIssue(
          'organization_connection_unavailable',
          'Remove or replace an organization that is no longer available.',
          {
            path: `relationshipEdges.${organizationId}`,
            stepId: 'connections',
          },
        ),
      )
  },
  species: (draft, context, choiceSets) => [
    ...validateSpecies(draft, context),
    ...validateChoiceSetsForStep(draft, context, choiceSets, 'species'),
  ],
  class: (draft, context) => validateClass(draft, context),
  abilities: (draft, context) =>
    validateAbilities(draft, resolveBuilderStandardArray(context, draft.class.level)),
  feats: (draft, context, choiceSets) =>
    validateChoiceSetsForStep(draft, context, choiceSets, 'feats'),
  proficiencies: (draft, context, choiceSets) =>
    validateChoiceSetsForStep(draft, context, choiceSets, 'proficiencies'),
  equipment: (draft, context, choiceSets) => [
    ...validateChoiceSetsForStep(draft, context, choiceSets, 'equipment'),
    ...validateEquipment(draft, context),
  ],
  spells: (draft, context, choiceSets) =>
    validateChoiceSetsForStep(draft, context, choiceSets, 'spells'),
  review: () => [],
}

function validateAllSteps(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  choiceSets: readonly ChoiceSet[],
  requireAlignment: boolean,
): CharacterBuildValidationIssue[] {
  const stepIssues = resolveEffectiveBuilderSteps(context, draft).flatMap((step) =>
    STEP_VALIDATORS[step.id](draft, context, choiceSets),
  )

  if (requireAlignment) {
    return [
      ...stepIssues,
      ...validateIdentity(draft, { requireAlignment: true, requireGender: true }).filter(
        (entry) => entry.code === 'alignment_required' || entry.code === 'gender_required',
      ),
    ]
  }

  return stepIssues
}

function shouldValidateChoiceStep(
  stepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution,
): boolean {
  if (!isChoiceStep(stepId)) return true
  return resolution.choices.status === 'ready'
}

/**
 * Validates a character builder draft.
 *
 * - `draft` — soft warnings for rail badges and preview (all issues, non-blocking).
 * - `stepSubmit` — blocks Continue for `options.stepId` only.
 * - `finalSubmit` — full pass required before finalization.
 */
export function validateCharacterBuild(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  phase: CharacterBuildValidationPhase,
  options: CharacterBuildEngineOptions = {},
): CharacterBuildValidationResult {
  const completeness = resolveCharacterBuildCompleteness(options)
  const resolution = options.resolution ?? resolveCharacterBuild(draft, context, { completeness })
  const choiceSets = resolutionChoiceSets(resolution) ?? []

  if (phase === 'draft') {
    const issues = validateAllSteps(draft, context, choiceSets, false)
    return { ok: true, issues }
  }

  if (phase === 'stepSubmit') {
    const stepId = options.stepId
    if (!stepId) {
      return {
        ok: false,
        issues: [
          validationIssue('step_id_required', characterBuilderValidationMessages.stepIncomplete(), {
            path: 'stepId',
          }),
        ],
      }
    }

    if (!shouldValidateChoiceStep(stepId, resolution)) {
      return {
        ok: false,
        issues: [
          validationIssue(
            'choice_sets_loading',
            characterBuilderValidationMessages.choiceSetsLoading(),
            { stepId },
          ),
        ],
      }
    }

    const issues = STEP_VALIDATORS[stepId](draft, context, choiceSets)
    return { ok: issues.length === 0, issues }
  }

  const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)
  const effectiveStepIds = new Set(effectiveSteps.map((step) => step.id))
  const issues = [
    ...effectiveSteps.flatMap((step) => STEP_VALIDATORS[step.id](draft, context, choiceSets)),
    ...validateIdentity(draft, { requireAlignment: true, requireGender: true }).filter(
      (entry) => entry.code === 'alignment_required' || entry.code === 'gender_required',
    ),
    ...(!effectiveStepIds.has('connections') && draft.relationshipEdges.length > 0
      ? STEP_VALIDATORS.connections(draft, context, choiceSets)
      : []),
    ...validateEquipmentPurchases(draft, context),
    ...validateGrantedSpellReferences(draft, context),
    ...validateOrphanChoiceSelections(draft, choiceSets),
  ]
  return { ok: issues.length === 0, issues }
}
