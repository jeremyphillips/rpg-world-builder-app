import { ABILITY_IDS } from '../../vocab/ability'
import { getSpeciesHeritageSentenceForm } from '../../vocab/species/heritage'
import {
  getContentTypeCapitalizedSentenceLabel,
  getContentTypeSentenceForm,
  getContentTypeTerm,
} from '../../primitives/content/content-type-terms'
import { DEFAULT_STANDARD_ARRAY } from '../../primitives/standard-array'
import { isStandardArrayAssignment } from './ability/ability-generation'
import type { ChoiceSet, ChoiceType } from './choice-set'
import { areChoiceSetsBlocking, choiceSetStatusById } from './resolution/choice-set-status'
import {
  resolutionChoiceSets,
  resolutionChoiceSetStatuses,
  type CharacterBuildResolution,
} from './resolution/resolve-character-build'
import type { CharacterBuildContext } from './context'
import { isClassProgressionApplicable } from './progression/character-level-policy'
import { getCharacterBuilderChromeMessages } from './messages/character-builder-chrome-messages'
import { resolveCharacterBuilderChromeVariant } from './messages/character-builder-chrome-variant'
import type { CharacterBuilderDraft } from './draft/draft'
import { type BuilderStep, type BuilderStepStatus } from '../../character-builder/builder-step'
import {
  CHARACTER_BUILDER_STEP_IDS,
  type CharacterBuilderStepId,
} from '../../character-builder/step-ids'

export type { BuilderStep, BuilderStepStatus }
import { characterRelationshipDraftEdgesSchema } from '../character-relationships/draft'
import { indexCharacterBuildCatalog, isCharacterConnectionsStepApplicable } from './context'
import { collectActiveCharacterGrants } from './resolvers/grants/collect-active-character-grants'
import { isFeatGrantOccurrenceComplete } from './resolvers/feats/resolve-feat-pick-configuration-complete'
import { isFeatsBuilderStepApplicable } from './resolvers/feats/resolve-feats-step-applicability'

type BuilderStepMeta = {
  readonly label: string
  /** Step subhead in the main panel. */
  readonly description: string
  /** Optional tighter copy for the step rail; defaults to `description`. */
  readonly compactDescription?: string
  /**
   * When true, the step stays `deferred` until resolvers supply ChoiceSets.
   * Species is excluded — primary species selection is always available in the shell.
   */
  readonly deferredUntilChoiceSetsResolved?: true
  readonly isApplicable?: (context: CharacterBuildContext, draft: CharacterBuilderDraft) => boolean
}

const BUILDER_STEP_METADATA = {
  identity: {
    label: 'Identity',
    description: 'Gender, name, and alignment',
  },
  connections: {
    label: 'Connections',
    description:
      'Define important people, organizations, places, and property connected to your character.',
    compactDescription:
      'Define important people, organizations, places, and property connected to your character.',
    isApplicable: (context) => isCharacterConnectionsStepApplicable(context),
  },
  species: {
    label: getContentTypeTerm('species').label,
    description: `Choose your character's ${getContentTypeSentenceForm('species')} and ${getSpeciesHeritageSentenceForm(1)}`,
  },
  class: {
    label: getContentTypeTerm('classes').label,
    description: `Choose your character's ${getContentTypeSentenceForm('classes')}`,
    isApplicable: (_context, draft) => isClassProgressionApplicable(draft.class.level),
  },
  abilities: {
    label: 'Abilities',
    description: 'Assign your six ability scores',
  },
  feats: {
    label: getContentTypeCapitalizedSentenceLabel('feats', { plural: true }),
    description: 'Choose feats and ability improvements',
    compactDescription: 'Choose feats and ability improvements',
    deferredUntilChoiceSetsResolved: true,
    isApplicable: (context, draft) => isFeatsBuilderStepApplicable(context, draft),
  },
  proficiencies: {
    label: 'Proficiencies',
    description: 'Choose skill and other proficiencies',
    deferredUntilChoiceSetsResolved: true,
  },
  equipment: {
    label: getContentTypeTerm('equipment').label,
    description: `Choose your starting ${getContentTypeSentenceForm('equipment')}`,
    deferredUntilChoiceSetsResolved: true,
  },
  spells: {
    label: getContentTypeCapitalizedSentenceLabel('spells', { plural: true }),
    description: `Choose your starting ${getContentTypeSentenceForm('spells', 2)}`,
    deferredUntilChoiceSetsResolved: true,
  },
  review: {
    label: 'Review',
    description: 'Review and finalize your character',
  },
} as const satisfies Record<CharacterBuilderStepId, BuilderStepMeta>

function toBuilderStep(id: CharacterBuilderStepId): BuilderStep {
  const meta = BUILDER_STEP_METADATA[id]
  const step: BuilderStep = {
    id,
    label: meta.label,
    description: meta.description,
  }

  if ('compactDescription' in meta && meta.compactDescription) {
    step.compactDescription = meta.compactDescription
  }

  return step
}

/** Ordered wizard steps — ids and order come from {@link CHARACTER_BUILDER_STEP_IDS}. */
export const BUILDER_STEPS: readonly BuilderStep[] = CHARACTER_BUILDER_STEP_IDS.map(toBuilderStep)

/** Registered steps filtered to those applicable to the current build and draft. */
export function resolveEffectiveBuilderSteps(
  context: CharacterBuildContext,
  draft: CharacterBuilderDraft,
): readonly BuilderStep[] {
  return BUILDER_STEPS.filter((step) => {
    const metadata = BUILDER_STEP_METADATA[step.id]
    const applicability = 'isApplicable' in metadata ? metadata.isApplicable : undefined
    return applicability ? applicability(context, draft) : true
  })
}

/** Whether a step id appears in the effective builder flow for the current context and draft. */
export function isEffectiveBuilderStep(
  context: CharacterBuildContext,
  draft: CharacterBuilderDraft,
  stepId: CharacterBuilderStepId,
): boolean {
  return resolveEffectiveBuilderSteps(context, draft).some((step) => step.id === stepId)
}

/** Short label for a wizard step (rail, review summaries, etc.). */
export function getBuilderStepLabel(stepId: CharacterBuilderStepId): string {
  return BUILDER_STEP_METADATA[stepId].label
}

/** Full step subhead from static metadata (context-agnostic). */
export function getBuilderStepDescription(stepId: CharacterBuilderStepId): string {
  return BUILDER_STEP_METADATA[stepId].description
}

/** Tighter step rail copy; falls back to {@link getBuilderStepDescription}. */
export function getBuilderStepCompactDescription(stepId: CharacterBuilderStepId): string {
  const meta = BUILDER_STEP_METADATA[stepId]
  if ('compactDescription' in meta && meta.compactDescription) {
    return meta.compactDescription
  }

  return meta.description
}

/**
 * Context-aware step description for the builder rail.
 * Review step copy varies by chrome variant; other steps use compact metadata when set.
 */
export function resolveBuilderStepDescription(
  context: CharacterBuildContext,
  stepId: CharacterBuilderStepId,
): string {
  if (stepId === 'review') {
    const variant = resolveCharacterBuilderChromeVariant(context)
    return getCharacterBuilderChromeMessages(variant).reviewStepDescription
  }

  return getBuilderStepCompactDescription(stepId)
}

// ---------------------------------------------------------------------------
// Step → ChoiceType mapping
//
// `CHOICE_TYPE_STEP` is the single source of truth; `STEP_CHOICE_TYPES` is the
// inverted index for step-scoped ChoiceSet filtering.
// ---------------------------------------------------------------------------

export const CHOICE_TYPE_STEP = {
  trait: 'species',
  feat: 'feats',
  skillProficiency: 'proficiencies',
  weaponProficiency: 'proficiencies',
  toolProficiency: 'proficiencies',
  armorTraining: 'proficiencies',
  language: 'proficiencies',
  equipment: 'equipment',
  cantrip: 'spells',
  spell: 'spells',
} as const satisfies Record<ChoiceType, CharacterBuilderStepId>

function invertChoiceTypeStep(
  mapping: Record<ChoiceType, CharacterBuilderStepId>,
): Partial<Record<CharacterBuilderStepId, ReadonlySet<ChoiceType>>> {
  const byStep = new Map<CharacterBuilderStepId, Set<ChoiceType>>()

  for (const choiceType of Object.keys(mapping) as ChoiceType[]) {
    const stepId = mapping[choiceType]
    const types = byStep.get(stepId) ?? new Set<ChoiceType>()
    types.add(choiceType)
    byStep.set(stepId, types)
  }

  return Object.fromEntries(byStep) as Partial<
    Record<CharacterBuilderStepId, ReadonlySet<ChoiceType>>
  >
}

const STEP_CHOICE_TYPES = invertChoiceTypeStep(CHOICE_TYPE_STEP)

const DEFERRED_UNTIL_CHOICE_SETS_RESOLVED = new Set(
  CHARACTER_BUILDER_STEP_IDS.filter(
    (id) => 'deferredUntilChoiceSetsResolved' in BUILDER_STEP_METADATA[id],
  ),
)

/** Inverted index of {@link CHOICE_TYPE_STEP} — choice types grouped by step id. */
export const STEP_CHOICE_TYPES_BY_STEP = STEP_CHOICE_TYPES

/** Step ids that collect ChoiceSet selections (excludes identity, class, abilities, review). */
export const CHOICE_STEP_IDS = [
  ...new Set(Object.values(CHOICE_TYPE_STEP)),
] as const satisfies readonly CharacterBuilderStepId[]

export function isChoiceStep(stepId: CharacterBuilderStepId): boolean {
  return stepId in STEP_CHOICE_TYPES
}

/** Routes a ChoiceSet to the wizard step that owns its choice type. */
export function getChoiceSetStepId(choiceSet: ChoiceSet): CharacterBuilderStepId {
  return CHOICE_TYPE_STEP[choiceSet.choiceType]
}

function getChoiceSetsForStep(
  stepId: CharacterBuilderStepId,
  choiceSets: readonly ChoiceSet[],
): ChoiceSet[] {
  const types = STEP_CHOICE_TYPES[stepId]
  if (!types) return []
  return choiceSets.filter((cs) => types.has(cs.choiceType))
}

// ---------------------------------------------------------------------------
// Per-step completion predicates — draft-content checks only.
// Full rule-based validation (validate.ts, BENCH-080) is the second pass.
// ---------------------------------------------------------------------------

function isIdentityComplete(draft: CharacterBuilderDraft): boolean {
  return typeof draft.identity.name === 'string' && draft.identity.name.trim().length > 0
}

function isSpeciesComplete(
  draft: CharacterBuilderDraft,
  stepChoiceSets: readonly ChoiceSet[],
  resolution: CharacterBuildResolution | null,
): boolean {
  if (!draft.species.speciesId) return false
  if (!resolution) return stepChoiceSets.length === 0
  return isChoiceStepComplete(stepChoiceSets, resolution)
}

function isClassComplete(draft: CharacterBuilderDraft): boolean {
  if (!isClassProgressionApplicable(draft.class.level)) return true
  return typeof draft.class.classId === 'string' && draft.class.classId.length > 0
}

function isConnectionsComplete(draft: CharacterBuilderDraft): boolean {
  const parsed = characterRelationshipDraftEdgesSchema.safeParse(draft.relationshipEdges)
  if (!parsed.success) return false

  const organizationIds = parsed.data
    .filter((edge) => edge.kind === 'organizationMembership')
    .map((edge) => edge.organizationId)

  return new Set(organizationIds).size === organizationIds.length
}

function isAbilitiesComplete(
  draft: CharacterBuilderDraft,
  standardArray: readonly number[] = DEFAULT_STANDARD_ARRAY,
): boolean {
  if (!draft.abilities.method) return false
  const scores = draft.abilities.scores
  if (!scores) return false
  if (!ABILITY_IDS.every((ability) => typeof scores[ability] === 'number')) return false

  if (draft.abilities.method === 'standard-array') {
    return isStandardArrayAssignment(scores, standardArray)
  }

  return true
}

function isChoiceStepComplete(
  stepChoiceSets: readonly ChoiceSet[],
  resolution: CharacterBuildResolution,
): boolean {
  if (resolution.choices.status === 'unavailable') return false
  return !areChoiceSetsBlocking(stepChoiceSets, resolution.choices.statuses)
}

function isFeatsStepComplete(
  draft: CharacterBuilderDraft,
  stepChoiceSets: readonly ChoiceSet[],
  resolution: CharacterBuildResolution,
): boolean {
  if (resolution.choices.status === 'unavailable') return false
  if (!isChoiceStepComplete(stepChoiceSets, resolution)) return false

  const catalogIndex = indexCharacterBuildCatalog(resolution.context.catalog)
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: resolution.context,
  })
  const featOccurrences = cohort.filter(
    (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
  )

  return featOccurrences.every((occurrence) =>
    isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence),
  )
}

function isReviewComplete(
  draft: CharacterBuilderDraft,
  resolution: CharacterBuildResolution | null,
): boolean {
  const prerequisiteIds = BUILDER_STEPS.filter((s) => s.id !== 'review').map((s) => s.id)
  return prerequisiteIds.every((id) => {
    if (id === 'class' && !isClassProgressionApplicable(draft.class.level)) {
      return true
    }
    const status = getBuilderStepStatus(id, draft, resolution)
    return status === 'complete' || status === 'deferred'
  })
}

// ---------------------------------------------------------------------------
// Completion dispatch table — one predicate per step.
// Eliminates the switch statement from getBuilderStepStatus, keeping it below
// the cyclomatic threshold.
// ---------------------------------------------------------------------------

type StepCompletionArgs = [
  draft: CharacterBuilderDraft,
  stepChoiceSets: ChoiceSet[],
  resolution: CharacterBuildResolution | null,
  standardArray: readonly number[],
]

const STEP_COMPLETION_CHECKS: Record<
  CharacterBuilderStepId,
  (...args: StepCompletionArgs) => boolean
> = {
  identity: (draft) => isIdentityComplete(draft),
  connections: (draft) => isConnectionsComplete(draft),
  species: (draft, stepChoiceSets, resolution) =>
    isSpeciesComplete(draft, stepChoiceSets, resolution),
  class: (draft) => isClassComplete(draft),
  abilities: (draft, _stepChoiceSets, _resolution, standardArray) =>
    isAbilitiesComplete(draft, standardArray),
  feats: (draft, stepChoiceSets, resolution) =>
    resolution ? isFeatsStepComplete(draft, stepChoiceSets, resolution) : false,
  proficiencies: (draft, stepChoiceSets, resolution) => {
    if (!draft.class.classId && isClassProgressionApplicable(draft.class.level)) {
      return false
    }
    if (!resolution) return false
    return isChoiceStepComplete(stepChoiceSets, resolution)
  },
  equipment: (draft, stepChoiceSets, resolution) =>
    draft.equipment?.skipped === true ||
    (resolution ? isChoiceStepComplete(stepChoiceSets, resolution) : false),
  spells: (_draft, stepChoiceSets, resolution) =>
    resolution ? isChoiceStepComplete(stepChoiceSets, resolution) : false,
  review: (draft, _stepChoiceSets, resolution) => isReviewComplete(draft, resolution),
}

// ---------------------------------------------------------------------------
// getBuilderStepStatus — the single entry point for step status computation.
// ---------------------------------------------------------------------------

export type GetBuilderStepStatusOptions = {
  /** Standard array values for abilities-step multiset completion. Defaults to SRD. */
  standardArray?: readonly number[]
}

/**
 * Whether a step's required draft content is satisfied, ignoring navigation
 * position (`draft.currentStepId`). Use for rail icons and other cases where
 * "complete" must persist while revisiting an active step.
 */
function isChoiceResolutionDeferred(
  stepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution | null,
): boolean {
  if (!DEFERRED_UNTIL_CHOICE_SETS_RESOLVED.has(stepId)) return false
  if (resolution === null) return true
  return resolution.choices.status === 'unavailable'
}

export function isBuilderStepComplete(
  stepId: CharacterBuilderStepId,
  draft: CharacterBuilderDraft,
  resolution: CharacterBuildResolution | null,
  options?: GetBuilderStepStatusOptions,
): boolean {
  if (isChoiceResolutionDeferred(stepId, resolution)) {
    return false
  }

  const choiceSets = resolution ? resolutionChoiceSets(resolution) : null
  const stepChoiceSets = choiceSets !== null ? getChoiceSetsForStep(stepId, choiceSets) : []
  const standardArray = options?.standardArray ?? DEFAULT_STANDARD_ARRAY

  return STEP_COMPLETION_CHECKS[stepId](draft, stepChoiceSets, resolution, standardArray)
}

/**
 * Computes the display status of a builder step.
 *
 * @param stepId             - The step to evaluate.
 * @param draft              - The current draft state.
 * @param resolution - Memoized {@link resolveCharacterBuild} result, or `null` while catalog loads.
 */
export function getBuilderStepStatus(
  stepId: CharacterBuilderStepId,
  draft: CharacterBuilderDraft,
  resolution: CharacterBuildResolution | null,
  options?: GetBuilderStepStatusOptions,
): BuilderStepStatus {
  if (draft.currentStepId === stepId) return 'active'

  if (isChoiceResolutionDeferred(stepId, resolution)) {
    return 'deferred'
  }

  return isBuilderStepComplete(stepId, draft, resolution, options) ? 'complete' : 'incomplete'
}

/** Choice sets whose stored selections are blocking for the active resolution. */
export function blockingChoiceSetIds(resolution: CharacterBuildResolution): string[] {
  if (resolution.choices.status === 'unavailable') return []
  const statuses = choiceSetStatusById(resolutionChoiceSetStatuses(resolution))
  return resolution.choices.choiceSets
    .filter((choiceSet) => statuses.get(choiceSet.id)?.blocking)
    .map((choiceSet) => choiceSet.id)
}

/**
 * When a step drops from the effective flow, pick the next surviving step in
 * registry order, otherwise the closest preceding step.
 */
export function resolveSurvivingBuilderStepId(
  requestedStepId: CharacterBuilderStepId,
  effectiveSteps: readonly BuilderStep[],
): CharacterBuilderStepId | undefined {
  if (effectiveSteps.some((step) => step.id === requestedStepId)) {
    return requestedStepId
  }

  const effectiveIds = new Set(effectiveSteps.map((step) => step.id))
  const requestedIndex = BUILDER_STEPS.findIndex((step) => step.id === requestedStepId)

  for (let index = requestedIndex + 1; index < BUILDER_STEPS.length; index += 1) {
    const stepId = BUILDER_STEPS[index]!.id
    if (effectiveIds.has(stepId)) return stepId
  }

  for (let index = requestedIndex - 1; index >= 0; index -= 1) {
    const stepId = BUILDER_STEPS[index]!.id
    if (effectiveIds.has(stepId)) return stepId
  }

  return effectiveSteps[0]?.id
}
