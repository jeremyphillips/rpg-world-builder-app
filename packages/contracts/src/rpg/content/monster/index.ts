export { MONSTER_ACTION_SECTIONS } from './sections/action-sections'
export type { MonsterActionSection } from './sections/action-sections'
export {
  mergeLegendaryActionsBlock,
  monsterActionSectionRowPath,
  monsterActionSectionRows,
  readLegendaryActionsBlockFromUnknown,
  type LegendaryActionsPoolScalars,
  type MonsterActionSectionBody,
} from './sections/action-section-access'

export {
  monsterActionSchema,
  monsterBonusActionSchema,
  monsterLegendaryActionSchema,
  monsterReactionSchema,
  monsterActionDraftSchema,
  monsterBonusActionDraftSchema,
  monsterLegendaryActionDraftSchema,
  monsterReactionDraftSchema,
  PARRY_AC_BONUS_DEFAULT,
  PARRY_AC_BONUS_MAX,
  PARRY_AC_BONUS_MIN,
} from './action'
export {
  BONUS_STANDARD_ACTION_IDS,
  LEAP_DISTANCE_DEFAULT,
  LEAP_DISTANCE_EXCEEDS_MOVEMENT_MESSAGE,
  LEAP_DISTANCE_MAX,
  LEAP_MOVEMENT_DEFAULT,
  LEAP_MOVEMENT_MAX,
  TELEPORT_WITHIN_DEFAULT,
} from './action/schemas/bonus-standard-actions'
export type {
  BonusActionCombination,
  BonusStandardActionId,
} from './action/schemas/bonus-standard-actions'
export type {
  MonsterAction,
  MonsterActionDraft,
  MonsterActionDraftInput,
  MonsterBonusAction,
  MonsterBonusActionDraft,
  MonsterBonusActionDraftInput,
  MonsterLegendaryAction,
  MonsterLegendaryActionDraft,
  MonsterLegendaryActionDraftInput,
  MonsterReaction,
  MonsterReactionDraft,
  MonsterReactionDraftInput,
} from './action'
export {
  ACTIONS_ONLY_PRESET_IDS,
  MONSTER_SECTION_KINDS,
  monsterActionMoveDataLoss,
  monsterActionSectionMoveEligibility,
  monsterSectionAllowsKind,
  monsterSectionAllowsPreset,
  type MonsterActionSectionMoveDataLoss,
  type MonsterActionSectionMoveEligibility,
  type MonsterActionSectionMoveEligibilityReason,
} from './sections/action-section-eligibility'

export { monsterArmorClassSchema, monsterHitPointsSchema } from './stat-block'

export {
  monsterTraitSchema,
  monsterTraitDraftSchema,
  classifyMonsterTraitDraftRow,
  type MonsterTraitDraft,
  type ClassifiedMonsterTraitDraftRow,
  type MonsterTrait,
} from './traits'

export {
  monsterEquipmentEntrySchema,
  monsterBodyFields,
  monsterBodySchema,
  monsterBodyDraftSchema,
  monsterSchema,
  monsterDraftStoredSchema,
  createMonsterInputSchema,
  createMonsterDraftInputSchema,
  updateMonsterInputSchema,
  updateMonsterDraftInputSchema,
  monsterPatchSchema,
  type MonsterBody,
  type MonsterBodyDraft,
  type Monster,
  type MonsterDraft,
  type CreateMonsterInput,
  type CreateMonsterDraftInput,
  type UpdateMonsterInput,
  type UpdateMonsterDraftInput,
  type MonsterPatch,
} from './body'

export { refineMonsterBody } from './body-refinements/refine-monster-body'

export {
  monsterLairDraftSchema,
  monsterLairExperienceDraftSchema,
  monsterLairExperienceModeSchema,
  monsterLairExperienceSchema,
  monsterLairSchema,
  type MonsterLair,
  type MonsterLairDraft,
} from './lair/lair-schema'
export {
  MONSTER_LAIR_CUSTOM_XP_MESSAGE,
  MONSTER_LAIR_SUGGESTED_UNAVAILABLE_MESSAGE,
  isMonsterLairExperienceActive,
  refineMonsterLair,
  resolveMonsterInLairExperiencePoints,
} from './lair/lair-refinements'
export {
  monsterLairCustomXpMinimumHint,
  monsterLairInLairXpMustExceedBaseMessage,
} from './lair/lair-experience-messages'
export {
  resolveMonsterBaseExperiencePoints,
  type MonsterBaseExperienceInput,
} from '../../vocab/challenge-rating'
export {
  collectMonsterCatalogIssues,
  MONSTER_CATALOG_ISSUE_CODE,
} from './catalog/monster-catalog-issues'
export type {
  MonsterCatalogIssueBody,
  MonsterCatalogIssueCode,
  MonsterCatalogs,
} from './catalog/monster-catalog-issues'

export * from './catalog/monster-classification'
