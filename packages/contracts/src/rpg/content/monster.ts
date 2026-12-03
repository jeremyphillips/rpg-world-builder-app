export { MONSTER_ACTION_SECTIONS } from './monster/sections/action-sections'
export type { MonsterActionSection } from './monster/sections/action-sections'
export {
  mergeLegendaryActionsBlock,
  monsterActionSectionRowPath,
  monsterActionSectionRows,
  readLegendaryActionsBlockFromUnknown,
  type LegendaryActionsPoolScalars,
  type MonsterActionSectionBody,
} from './monster/sections/action-section-access'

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
} from './monster/action'
export {
  BONUS_STANDARD_ACTION_IDS,
  LEAP_DISTANCE_DEFAULT,
  LEAP_DISTANCE_EXCEEDS_MOVEMENT_MESSAGE,
  LEAP_DISTANCE_MAX,
  LEAP_MOVEMENT_DEFAULT,
  LEAP_MOVEMENT_MAX,
  TELEPORT_WITHIN_DEFAULT,
} from './monster/action/schemas/bonus-standard-actions'
export type {
  BonusActionCombination,
  BonusStandardActionId,
} from './monster/action/schemas/bonus-standard-actions'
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
} from './monster/action'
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
} from './monster/sections/action-section-eligibility'

export { monsterArmorClassSchema, monsterHitPointsSchema } from './monster/stat-block'

export {
  monsterTraitSchema,
  monsterTraitDraftSchema,
  classifyMonsterTraitDraftRow,
  type MonsterTraitDraft,
  type ClassifiedMonsterTraitDraftRow,
  type MonsterTrait,
} from './monster/traits'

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
} from './monster/body'

export { refineMonsterBody } from './monster/body-refinements/refine-monster-body'

export {
  monsterLairDraftSchema,
  monsterLairExperienceDraftSchema,
  monsterLairExperienceModeSchema,
  monsterLairExperienceSchema,
  monsterLairSchema,
  type MonsterLair,
  type MonsterLairDraft,
} from './monster/lair/lair-schema'
export {
  MONSTER_LAIR_CUSTOM_XP_MESSAGE,
  MONSTER_LAIR_SUGGESTED_UNAVAILABLE_MESSAGE,
  isMonsterLairExperienceActive,
  refineMonsterLair,
  resolveMonsterInLairExperiencePoints,
} from './monster/lair/lair-refinements'
export {
  monsterLairCustomXpMinimumHint,
  monsterLairInLairXpMustExceedBaseMessage,
} from './monster/lair/lair-experience-messages'
export {
  resolveMonsterBaseExperiencePoints,
  type MonsterBaseExperienceInput,
} from '../vocab/challenge-rating'
export {
  collectMonsterCatalogIssues,
  MONSTER_CATALOG_ISSUE_CODE,
} from './monster/catalog/monster-catalog-issues'
export type {
  MonsterCatalogIssueBody,
  MonsterCatalogIssueCode,
  MonsterCatalogs,
} from './monster/catalog/monster-catalog-issues'

export * from './monster/catalog/monster-classification'
