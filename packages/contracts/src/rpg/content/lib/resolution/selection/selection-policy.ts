export {
  RESOLUTION_METHOD_OPTIONS,
  applyMethodOptionPatch,
  getApplicationPatternAvailability,
  getEffectKindAvailability,
  getMethodAvailability,
  isEffectKindAllowedForState,
  isResolutionEffectKind,
  stateAfterPatch,
  toMethodOption,
} from './selection-availability'
export {
  outcomeReferencesEffect,
  planOutcomeMethodChange,
  stripEffectFromOutcomes,
  type OutcomeMethodChangePlan,
} from '../outcomes/outcome-change-plan'
export {
  applyResolutionStructuralCleanup,
  buildIncompatibleSelectionClearPatch,
  planResolutionChange,
  resolutionChangeRequiresConfirm,
} from './selection-change-plan'
