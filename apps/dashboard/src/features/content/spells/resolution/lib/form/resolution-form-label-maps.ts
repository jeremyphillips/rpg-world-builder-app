import { DAMAGE_TYPE_TERM, formatSpellLevel } from '@rpg/contracts'

import { vocabularyFieldLabel } from '@/features/vocabulary'

export const RESOLUTION_SECTION_LABELS = {
  selection: 'Selection',
  target: 'Target',
  check: 'How it resolves',
  resolution: 'Resolution',
  effectsAndOutcomes: 'Effects & outcomes',
  effectsAndOutcomesHint: 'Define what the spell does, then choose when each effect applies.',
  authoredEffects: 'Authored effects',
  authoredEffectsDescription:
    'Define each effect once. Outcome branches reference these effects below.',
  projectiles: 'Projectiles',
  damage: 'Damage',
  outcomeBranches: 'Outcome branches',
  preview: 'Preview',
  addResolution: 'Add resolution',
  emptyState: 'No structured resolution configured.',
  outcomesIncomplete: 'Complete target, method, and effects to preview generated outcomes.',
  outcomesHint:
    'Choose which authored effects apply in each branch and whether each applies fully or partially.',
  outcomeEmptySummary: 'No modeled effect.',
  outcomeNoAuthoredEffectsAvailable: 'No authored effects available.',
  outcomeAuthorEffectsHint: 'Author an effect above to apply it here.',
  outcomeNoCompleteEffectsAvailable: 'No complete effects available.',
  outcomeCompleteEffectsHint: 'Complete an authored effect before applying it.',
  outcomeAllEffectsApplied: 'All authored effects are already applied.',
  outcomeUnavailableGroup: 'Unavailable',
  outcomeAvailableGroup: 'Available',
  outcomeIncompleteEffect: 'Incomplete effect',
  outcomeUnknownEffect: 'Unknown effect',
  configureMissOutcome: 'Configure miss outcome',
  addAuthoredEffect: 'Add effect',
  addAppliedEffect: 'Add applied effect',
  appliedEffects: 'Applied effects',
  primaryOutcomeEmptyWarning:
    'The primary outcome for this resolution method has no modeled effects or additional behavior.',
  hitNote: 'Additional behavior',
  addOutcomeNote: 'Add additional behavior',
  outcomeNotePlaceholder: 'Describe behavior not modeled above...',
  selectionNoneHint: 'This resolution requires no target or origin selection.',
  selectionSelfRecipientHint: 'Recipient — You',
  selectionSelfOriginHint: 'Origin — You (caster is the fixed origin for this area).',
  selectionAffectedAreaHint:
    'Affected — Creatures and objects in the area (not individually selected).',
  progression: 'Progression',
  progressionHint:
    'Define how this spell changes with character level or higher-level spell slots.',
  progressionEmpty: 'No progression configured',
  addProgression: 'Add progression',
  addProgressionTrack: 'Add track',
  progressionCantripMode: 'Character-level thresholds',
  progressionLeveledMode: 'Higher-level slot scaling',
  progressionBaseValue: 'Base value',
  progressionBaseAtLevel: (level: number) => `Base at ${formatSpellLevel(level)} level`,
  progressionEachSlotAbove: (level: number) => `Each slot above ${formatSpellLevel(level)}`,
} as const

export const OUTCOME_APPLICATION_MENU_GROUPS = [
  { id: 'available', label: RESOLUTION_SECTION_LABELS.outcomeAvailableGroup },
  { id: 'unavailable', label: RESOLUTION_SECTION_LABELS.outcomeUnavailableGroup },
] as const

export const RESOLUTION_FIELD_LABELS = {
  selectionMode: 'Selection mode',
  target: '',
  targetCount: 'Target count',
  countKind: 'Target count kind',
  targetKind: 'Target kind',
  proximityKind: 'Proximity',
  proximityDistance: 'Distance',
  proximityReachDistance: 'Reach distance',
  originDistance: 'Origin distance',
  areaOfEffect: 'Area of effect',
  method: 'Method',
  methodKind: 'Method',
  applicationPattern: 'Application pattern',
  applicationPatternHint:
    'Describes how the effects are repeated or distributed. Choose Projectiles when each dart, beam, or similar instance applies the effects separately.',
  projectileCount: 'Count',
  projectileUnitLabelSingular: 'Projectile label (singular)',
  projectileUnitLabelPlural: 'Projectile label (plural)',
  attackType: 'Attack type',
  saveAbility: 'Saving throw',
  damageRoll: 'Damage roll',
  damageType: vocabularyFieldLabel(DAMAGE_TYPE_TERM),
  hitNote: RESOLUTION_SECTION_LABELS.hitNote,
  outcomeApplicationAmount: 'Application',
} as const
