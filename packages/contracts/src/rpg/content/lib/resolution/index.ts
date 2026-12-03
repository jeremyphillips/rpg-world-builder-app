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
} from './schema'
export {
  deriveDefaultEffectRecipient,
  deriveEffectRecipientFromResolution,
  isResolutionTargetConfigured,
  resolutionEffectFormatOptions,
} from './effect-context'
export {
  getEffectTargetAvailability,
  isCreatureOnlyResolutionEffectKind,
  isEffectKindAllowedForTarget,
  type CreatureOnlyResolutionEffectKind,
  type EffectTargetCompatibilityContext,
} from './effect-target-compatibility'
export {
  formatEffectResolutionMethod,
  type ResolutionMethodFormatAdapter,
  type ResolutionMethodFormatRegister,
} from './format-method'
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
} from './format-effect-lines'
export { formatResolutionOutcomeLine, formatResolutionOutcomes } from './format-outcomes'
export {
  formatConditionReplacementSentence,
  formatOrderedOutcomeEffects,
  formatRepeatSaveTransition,
} from './format-ordered-outcome-effects'
export {
  hasMeaningfulRepeatSave,
  hasMeaningfulRepeatSaveSecondFailure,
  repeatSaveSchema,
  repeatSaveSecondFailureSchema,
  repeatSaveTimingSchema,
  type RepeatSave,
  type RepeatSaveSecondFailure,
  type RepeatSaveTiming,
} from './repeat-save'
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
} from './format-target'
export {
  formatAreaOccupantCreaturePhrase,
  formatTargetHeadNoun,
  formatTargetQualifyingClauses,
  formatTargetSightPhrase,
} from './format-target-composition'
export {
  formatResolutionRequirementRowTitle,
  type ResolutionRequirementRowTitleOptions,
} from './format-requirement-row-title'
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
} from './requirement-target-compatibility'
export {
  formatRequirementTargetIncompatibilityMessage,
  RESOLUTION_REQUIREMENT_CREATURE_ONLY_VALIDATION,
  type RequirementTargetMessageTone,
} from './requirement-target-messages'
export {
  refineRequirementsForTargetKind,
  resolutionTargetRequirementSchema,
  resolutionTargetRequirementsSchema,
  resolutionTargetRequirementValidationMessages,
  type ResolutionTargetRequirement,
} from './target-requirements'
export {
  coerceRegisteredFixedAreaSaveResolution,
  isFixedAreaSaveFamily,
  registerFixedAreaSaveFamily,
} from './fixed-area-save-family'
export {
  inactiveMonsterSaveResolutionClearPaths,
  inactiveMonsterSaveResolutionFields,
  monsterSaveResolutionNeedsInactiveBranchClear,
  normalizeMonsterSaveResolutionForLifecycle,
  stripInactiveMonsterSaveResolutionBranches,
} from './monster-save-selection-mode-cleanup'
export {
  CREATURE_AUTHORING_DC_MODES,
  getSaveMechanicalDescriptor,
  registerSaveMechanicalDescriptor,
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptor,
  type SaveMechanicalEffectsCapability,
  type SaveMechanicalPresentation,
  type SaveMechanicalTargeting,
} from './save-mechanical-descriptor'
export { refineSaveHostConstraints } from './save-host-constraints'
export { registerSaveMechanicalDescriptors } from './save-mechanical-descriptors-registration'
export {
  SaveTargetingBinding,
  deathBurstResolutionTargetingBinding,
  envelopeSaveTargetingBinding,
  monsterSaveTargetingBinding,
  resolveEnvelopeSaveTargetingBinding,
} from './save-targeting-binding'
export {
  formatEffectResolutionSummary,
  formatEffectResolutionSummarySections,
  formatResolutionEffectSummarySections,
  type ResolutionSummarySection,
} from './format-summary'
export {
  getResolutionOutcomeAuthoringLabel,
  RESOLUTION_CONVENTIONAL_PRIMARY_OUTCOME,
  RESOLUTION_OUTCOME_AUTHORING_LABELS,
} from './outcome-display'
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
} from './outcome-slots'
export {
  outcomeReferencesEffect,
  planOutcomeMethodChange,
  stripEffectFromOutcomes,
  type OutcomeMethodChangePlan,
} from './outcome-change-plan'
export { DAMAGE_APPLICATION_AMOUNT_PRESENTATION } from './damage-application-labels'
export {
  planLinkedEffectAdd,
  planLinkedEffectRemove,
  type LinkedEffectAddPlan,
  type LinkedEffectPlacement,
  type LinkedEffectReference,
  type LinkedEffectRemovePlan,
} from './linked-effect-plan'
export { nextResolutionEffectId } from './resolution-effect-id-alloc'
export { mapOutcomeResultBetweenMethodKinds } from './outcome-method-map'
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
} from './selection-method-compatibility'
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
} from './selection-policy'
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
} from './selection-types'
export { resolutionValidationMessages } from './validation-messages'
export {
  assertEnvelopeSaveRowScopePrefix,
  deriveEnvelopeSaveAuthoringBinding,
  envelopeSaveAuthoringPaths,
  qualifyEnvelopeSaveAuthoringRowPath,
  type EnvelopeSaveAuthoringBinding,
  type EnvelopeSaveAuthoringBindingPaths,
} from './envelope-save-authoring-binding'
