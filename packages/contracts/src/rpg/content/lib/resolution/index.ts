export {
  RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
  RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
  RESOLUTION_PRIMARY_TEMPORARY_HIT_POINTS_EFFECT_ID,
  effectResolutionMethodSchema,
  effectResolutionMethodDraftSchema,
  effectResolutionSchema,
  resolutionEffectReferenceSchema,
  resolutionOutcomeEffectSchema,
  resolutionAutomaticMethodSchema,
  resolutionDamageEffectSchema,
  resolutionEffectIdSchema,
  resolutionEffectSchema,
  resolutionHealingEffectSchema,
  resolutionOriginSchema,
  resolutionOutcomeSchema,
  resolutionSavingThrowMethodSchema,
  resolutionSavingThrowMethodDraftSchema,
  savingThrowResolutionSchema,
  savingThrowResolutionDraftSchema,
  resolutionSelectionModeSchema,
  buildResolutionPublishEnvelope,
  resolutionEnvelopePublishFields,
  resolutionEnvelopeDraftFields,
  attachEnvelopePublishRefines,
  resolutionTargetProximitySchema,
  DEFAULT_RESOLUTION_TARGET,
  resolutionTargetSchema,
  resolutionTemporaryHitPointsEffectSchema,
  type EffectResolution,
  type SavingThrowResolution,
  type SavingThrowResolutionDraft,
  type EffectResolutionMethod,
  type ResolutionEnvelopePublishMethodSchema,
  type EffectResolutionMethodDraft,
  type EffectResolutionValidationInput,
  type ResolutionEffectReference,
  type ResolutionOutcomeEffect,
  type ResolutionDamageEffect,
  type ResolutionEffect,
  type ResolutionEffectId,
  type ResolutionHealingEffect,
  type ResolutionOrigin,
  type ResolutionOutcome,
  type ResolutionTarget,
  type ResolutionTargetProximity,
  type ResolutionEnvelopeBase,
  type ResolutionFormatInput,
  type ResolutionTemporaryHitPointsEffect,
} from './envelope/schema'
export {
  deriveDefaultEffectRecipient,
  deriveEffectRecipientFromResolution,
  isResolutionTargetConfigured,
  resolutionEffectFormatOptions,
} from './envelope/effect-context'
export {
  getEffectTargetAvailability,
  isCreatureOnlyResolutionEffectKind,
  isEffectKindAllowedForTarget,
  type CreatureOnlyResolutionEffectKind,
  type EffectTargetCompatibilityContext,
} from './requirements/effect-target-compatibility'
export {
  formatEffectResolutionMethod,
  type ResolutionMethodFormatAdapter,
  type ResolutionMethodFormatRegister,
} from './preview/format-method'
export {
  findResolutionDamageEffects,
  findResolutionHealingEffects,
  findResolutionTemporaryHitPointsEffects,
  formatResolutionDamage,
  formatResolutionDamageRoll,
  formatResolutionDamageValue,
  formatResolutionHealing,
  formatResolutionTemporaryHitPoints,
  formatResolutionApplicationSentence,
} from './preview/format-effect-lines'
export { formatResolutionOutcomeLine, formatResolutionOutcomes } from './outcomes/format-outcomes'
export {
  formatConditionReplacementSentence,
  formatOrderedOutcomeEffects,
  formatRepeatSaveTransition,
} from './outcomes/format-ordered-outcome-effects'
export {
  hasMeaningfulRepeatSave,
  hasMeaningfulRepeatSaveSecondFailure,
  repeatSaveSchema,
  repeatSaveSecondFailureSchema,
  repeatSaveTimingSchema,
  type RepeatSave,
  type RepeatSaveSecondFailure,
  type RepeatSaveTiming,
} from './outcomes/repeat-save'
export {
  formatResolutionAffectedAreaCopy,
  formatResolutionSelectionSections,
  formatResolutionTarget,
  formatResolutionTargetFromParts,
  formatResolutionTargetProximityPhrase,
  resolutionTargetCountSelectOptions,
  resolutionTargetCountInlineSelectOptions,
  RESOLUTION_AFFECTED_AREA_COPY,
  type ResolutionSelectionSection,
} from './preview/format-target'
export {
  formatAreaOccupantCreaturePhrase,
  formatTargetHeadNoun,
  formatTargetQualifyingClauses,
  formatTargetSightPhrase,
} from './preview/format-target-composition'
export {
  formatResolutionRequirementRowTitle,
  type ResolutionRequirementRowTitleOptions,
} from './requirements/format-requirement-row-title'
export {
  collectRequirementListIssues,
  formatRequirementTargetMenuNote,
  getRequirementAllowedPopulations,
  getRequirementAppendListConflict,
  getRequirementTargetIncompatibility,
  isRequirementCompatibleWithTargetKind,
  readRequirementCompatibilityInput,
  refineRequirementRowsForTargetKind,
  resolveRequirementAddMenuDisabledNote,
  type RequirementCompatibilityInput,
  type RequirementListIssueCode,
  type RequirementPopulation,
  type RequirementTargetIncompatibilityReason,
} from './requirements/requirement-target-compatibility'
export {
  formatRequirementTargetIncompatibilityMessage,
  RESOLUTION_REQUIREMENT_CREATURE_ONLY_VALIDATION,
  type RequirementTargetMessageTone,
} from './requirements/requirement-target-messages'
export {
  refineRequirementsForTargetKind,
  resolutionTargetRequirementSchema,
  resolutionTargetRequirementsSchema,
  resolutionTargetRequirementValidationMessages,
  type ResolutionTargetRequirement,
} from './requirements/target-requirements'
export {
  coerceRegisteredFixedAreaSaveResolution,
  isFixedAreaSaveFamily,
  registerFixedAreaSaveFamily,
} from './envelope-save/fixed-area-save-family'
export {
  inactiveMonsterSaveResolutionClearPaths,
  inactiveMonsterSaveResolutionFields,
  monsterSaveResolutionNeedsInactiveBranchClear,
  normalizeMonsterSaveResolutionForLifecycle,
  stripInactiveMonsterSaveResolutionBranches,
} from './selection/monster-save-selection-mode-cleanup'
export {
  CREATURE_AUTHORING_DC_MODES,
  getSaveMechanicalDescriptor,
  registerSaveMechanicalDescriptor,
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptor,
  type SaveMechanicalEffectsCapability,
  type SaveMechanicalPresentation,
  type SaveMechanicalTargeting,
} from './envelope-save/save-mechanical-descriptor'
export { refineSaveHostConstraints } from './envelope-save/save-host-constraints'
export { registerSaveMechanicalDescriptors } from './envelope-save/save-mechanical-descriptors-registration'
export {
  SaveTargetingBinding,
  deathBurstResolutionTargetingBinding,
  envelopeSaveTargetingBinding,
  monsterSaveTargetingBinding,
  resolveEnvelopeSaveTargetingBinding,
} from './envelope-save/save-targeting-binding'
export {
  formatEffectResolutionSummary,
  formatEffectResolutionSummarySections,
  formatResolutionEffectSummarySections,
  type ResolutionSummarySection,
} from './preview/format-summary'
export {
  getResolutionOutcomeAuthoringLabel,
  RESOLUTION_CONVENTIONAL_PRIMARY_OUTCOME,
  RESOLUTION_OUTCOME_AUTHORING_LABELS,
} from './outcomes/outcome-display'
export {
  buildDefaultOutcomeSlots,
  effectKindsSupportingPartialApplication,
  ensureOutcomeSlotsForMethod,
  findOutcomeByResult,
  getAllowedOutcomeResultsForMethod,
  getOptionalOutcomeResultsForMethod,
  getOutcomeResultsForMethod,
  hasMeaningfulOutcomeContent,
  isOutcomeEmpty,
  normalizeOutcomeOrder,
  stripEmptyOutcomeSlots,
  supportsPartialApplicationForEffectKind,
  type OutcomeLike,
} from './outcomes/outcome-slots'
export {
  outcomeReferencesEffect,
  planOutcomeMethodChange,
  stripEffectFromOutcomes,
  type OutcomeMethodChangePlan,
} from './outcomes/outcome-change-plan'
export { DAMAGE_APPLICATION_AMOUNT_PRESENTATION } from './envelope/damage-application-labels'
export {
  planLinkedEffectAdd,
  planLinkedEffectRemove,
  type LinkedEffectAddPlan,
  type LinkedEffectPlacement,
  type LinkedEffectReference,
  type LinkedEffectRemovePlan,
} from './envelope/linked-effect-plan'
export { nextResolutionEffectId } from './envelope/resolution-effect-id-alloc'
export { mapOutcomeResultBetweenMethodKinds } from './outcomes/outcome-method-map'
export {
  getSelectionMethodCapabilityRequired,
  getSelectionMethodCompatibility,
  getSelectionMethodCompatibilityReasonCode,
  isSelectionMethodAllowed,
  methodOptionToMethodKind,
  resolveSelectionMethodContextKey,
  resolveSelectionModeFromState,
  SELECTION_METHOD_COMPATIBILITY_MATRIX,
  SELECTION_METHOD_COMPATIBILITY_REASON_CODES,
  selectionMethodContextFromState,
  validateResolutionMethodCompatibility,
  type SelectionMethodCompatibility,
  type SelectionMethodCompatibilityReasonCode,
  type SelectionMethodContextKey,
} from './selection/selection-method-compatibility'
export {
  applyMethodOptionPatch,
  applyResolutionStructuralCleanup,
  buildIncompatibleSelectionClearPatch,
  getApplicationPatternAvailability,
  getEffectKindAvailability,
  getMethodAvailability,
  isEffectKindAllowedForState,
  isResolutionEffectKind,
  planResolutionChange,
  resolutionChangeRequiresConfirm,
  RESOLUTION_METHOD_OPTIONS,
  toMethodOption,
} from './selection/selection-policy'
export type {
  IncompatibleSelection,
  OptionAvailability,
  ResolutionApplicationPatternFormKind,
  ResolutionAvailabilityReason,
  ResolutionChangePlan,
  ResolutionChangeRequest,
  ResolutionEffectKind,
  ResolutionEffectRef,
  ResolutionMethodOption,
  ResolutionOutcomeRef,
  ResolutionPatch,
  ResolutionSelectionField,
  ResolutionSelectionState,
  ResolutionWarning,
  ResolutionWarningCode,
} from './selection/selection-types'
export { resolutionValidationMessages } from './validation-messages'
export {
  assertEnvelopeSaveRowScopePrefix,
  deriveEnvelopeSaveAuthoringBinding,
  envelopeSaveAuthoringPaths,
  qualifyEnvelopeSaveAuthoringRowPath,
  type EnvelopeSaveAuthoringBinding,
  type EnvelopeSaveAuthoringBindingPaths,
} from './envelope-save/envelope-save-authoring-binding'
