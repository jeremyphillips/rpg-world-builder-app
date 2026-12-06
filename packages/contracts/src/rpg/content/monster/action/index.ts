export {
  monsterActionSchema,
  monsterActionDraftSchema,
  type MonsterAction,
  type MonsterActionDraft,
  type MonsterActionDraftInput,
} from './schemas/actions-schema'
export {
  monsterBonusActionSchema,
  monsterBonusActionDraftSchema,
  bonusTeleportPassengerSchema,
  type MonsterBonusAction,
  type MonsterBonusActionDraft,
  type MonsterBonusActionDraftInput,
  type BonusTeleportPassenger,
} from './schemas/bonus-schema'
export {
  monsterLegendaryActionSchema,
  monsterLegendaryActionDraftSchema,
  monsterLegendaryActionsBlockSchema,
  monsterLegendaryActionsBlockDraftSchema,
  type MonsterLegendaryAction,
  type MonsterLegendaryActionDraft,
  type MonsterLegendaryActionDraftInput,
  type MonsterLegendaryActionsBlock,
  type MonsterLegendaryActionsBlockDraft,
} from './schemas/legendary-schema'
export {
  monsterReactionSchema,
  monsterReactionDraftSchema,
  type MonsterReaction,
  type MonsterReactionDraft,
  type MonsterReactionDraftInput,
} from './schemas/reaction-schema'
export {
  PARRY_AC_BONUS_MIN,
  PARRY_AC_BONUS_MAX,
  PARRY_AC_BONUS_DEFAULT,
  NATURAL_WEAPON_PROPERTIES,
} from './schemas/shared-fragments'
export { refineMonsterSpellEntries } from './refinements/spell-refinements'
export {
  CUSTOM_TRAIT_RULES_TEXT_MESSAGE,
  SPECIAL_ACTION_RULES_TEXT_MESSAGE,
  monsterRichTextIsEmpty,
} from './refinements/save-refinements'
export {
  CONTENT_CUSTOM_ACQUISITION_ACTION_TITLE,
  CONTENT_CUSTOM_ACQUISITION_DESCRIPTION,
  CONTENT_CUSTOM_ACQUISITION_FEATURE_TITLE,
  CONTENT_CUSTOM_ACQUISITION_TRAIT_TITLE,
  MONSTER_CUSTOM_KIND_ACQUISITION_TITLE,
} from './authoring/custom-acquisition-copy'
export { refineMonsterActionShape } from './refinements/shape-refinements'
export {
  acquisitionStateForItem,
  collectRepeatabilityViolations,
  type RepeatabilityViolation,
  MONSTER_SINGLETON_KINDS,
  MONSTER_SINGLETON_PRESET_IDS,
  type AcquisitionItemState,
  type MonsterActionRowLike,
  type MonsterActionSectionRows,
} from './authoring/action-repeatability'
export {
  ACTION_REFERENCE_CHOOSE_FROM_ACTIONS,
  ACTION_REFERENCE_DUPLICATE_MESSAGE,
  CHOOSE_ATTACK_FROM_ACTIONS,
  LEGENDARY_REFERENCE_ATTACK_CHOICE_MESSAGE,
  MULTIATTACK_REFERENCE_DUPLICATE_MESSAGE,
  MULTIATTACK_REFERENCE_INVALID_KIND_MESSAGE,
  MULTIATTACK_REFERENCE_MISSING_MESSAGE,
  MULTIATTACK_REFERENCE_SELF_MESSAGE,
  MULTIATTACK_SECTION_MESSAGE,
  actionReferenceInvalidKindMessage,
} from './references/reference-messages'
export {
  multiattackEligibilityKinds,
  multiattackRowEligibleForPurpose,
  type MultiattackEligibilityPurpose,
} from './multiattack/multiattack-eligibility'
export {
  multiattackUseClauseHasRepetition,
  multiattackUseClauseRepetitionEligible,
  multiattackUseClauseRepetitionInvalid,
  multiattackUseClauseRepetitionRepairRequired,
  multiattackUseRepetitionPhrase,
} from './multiattack/multiattack-use-repetition'
export { multiattackValidationMessages } from './multiattack/multiattack-validation-messages'
export {
  actionIdAppearsInAttackSteps,
  meaningfulMultiattackTargetActionIds,
  multiattackReplacementShowsStaticCount,
  multiattackSequenceAttackIds,
  primaryAttackSlotTotal,
  replacementCountMax,
  targetedAttackSlotTotal,
} from './multiattack/multiattack-replacement-budget'
export {
  classifyMultiattackReplacementChoice,
  isMultiattackReplacementChoiceRedundant,
  multiattackReplacementChoiceKey,
  siblingMultiattackReplacementChoiceKeys,
  type MultiattackReplacementChoiceRef,
  type MultiattackReplacementRedundancy,
} from './multiattack/multiattack-replacement-choice-eligibility'
export {
  isMultiattackAttackGroup,
  isMultiattackUseClause,
  multiattackPositiveInt,
  type MultiattackAlternative,
  type MultiattackAttackGroup,
  type MultiattackDraftStep,
  type MultiattackPublishedStep,
  type MultiattackReplacement,
  type MultiattackUseChoice,
  type MultiattackUseSingle,
} from './multiattack/multiattack-schemas'
export {
  actionsReferencingAction,
  monsterReferencedActionIds,
  stripReferencedActionId,
} from './references/action-references'
export type { ReferencedActionRow } from './references/action-references'
export { planMonsterActionRemoval, shapeShiftRows } from './references/action-removal-plan'
export type {
  MonsterActionPlanBody,
  MonsterActionRemovalPlan,
} from './references/action-removal-plan'
export { monsterActionOccurrenceMessages } from './authoring/action-occurrence-messages'
