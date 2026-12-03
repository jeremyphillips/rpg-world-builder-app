import { defineMessage } from '../../../../validation/define-message'

// ---------------------------------------------------------------------------
// Effect resolution validation messages (tier 2).
// ---------------------------------------------------------------------------

export const resolutionValidationMessages = {
  duplicateEffectId: defineMessage(
    'validation.resolution.duplicateEffectId',
    () => 'Each resolution effect must have a unique id.',
  ),
  duplicateOutcomeResult: defineMessage(
    'validation.resolution.duplicateOutcomeResult',
    () => 'Each outcome must have a unique result.',
  ),
  unknownEffectReference: defineMessage<{ effectId: string }>(
    'validation.resolution.unknownEffectReference',
    ({ effectId }) => `Outcome references unknown effect "${effectId}".`,
  ),
  outcomeResultNotAllowedForMethod: defineMessage<{ result: string }>(
    'validation.resolution.outcomeResultNotAllowedForMethod',
    ({ result }) => `Outcome result "${result}" is not allowed for this resolution method.`,
  ),
  resolutionRequiresMeaningfulOutcome: defineMessage(
    'validation.resolution.resolutionRequiresMeaningfulOutcome',
    () => 'Add at least one outcome with an effect.',
  ),
  duplicateOutcomeApplicationEffectId: defineMessage(
    'validation.resolution.duplicateOutcomeApplicationEffectId',
    () => 'Each effect can only be applied once per outcome.',
  ),
  halfNotSupportedForEffectKind: defineMessage<{ kind: string }>(
    'validation.resolution.halfNotSupportedForEffectKind',
    ({ kind }) => `Half application is not supported for "${kind}" effects in this version.`,
  ),
  effectKindIncompatibleWithTarget: defineMessage<{ kind: string; targetKind: string }>(
    'validation.resolution.effectKindIncompatibleWithTarget',
    ({ kind, targetKind }) =>
      `"${kind}" effects cannot target ${targetKind === 'object' ? 'objects' : 'creatures or objects'}.`,
  ),
  targetRequiredForTargetsMode: defineMessage(
    'validation.resolution.targetRequiredForTargetsMode',
    () => 'Add a target when selection mode is Targets.',
  ),
  originRequiredForPointMode: defineMessage(
    'validation.resolution.originRequiredForPointMode',
    () => 'Add an origin distance when selection mode is Point.',
  ),
  targetForbiddenForMode: defineMessage<{ mode: string }>(
    'validation.resolution.targetForbiddenForMode',
    ({ mode }) => `Target is not allowed when selection mode is "${mode}".`,
  ),
  originForbiddenForMode: defineMessage<{ mode: string }>(
    'validation.resolution.originForbiddenForMode',
    ({ mode }) => `Origin is not allowed when selection mode is "${mode}".`,
  ),
  areaForbiddenForMode: defineMessage<{ mode: string }>(
    'validation.resolution.areaForbiddenForMode',
    ({ mode }) => `Area of effect is not allowed when selection mode is "${mode}".`,
  ),
  occupantRequirementsRequireArea: defineMessage(
    'validation.resolution.occupantRequirementsRequireArea',
    () => 'Area occupant requirements are only allowed when an area of effect is present.',
  ),
  repeatSaveOnlyOnFailedSave: defineMessage(
    'validation.resolution.repeatSaveOnlyOnFailedSave',
    () => 'Repeat save is only allowed on a failed save outcome.',
  ),
  repeatSaveRequiresSecondFailure: defineMessage(
    'validation.resolution.repeatSaveRequiresSecondFailure',
    () => 'Add a second failure effect or note when repeat save is authored.',
  ),
  invalidConditionReplacementReference: defineMessage<{ conditionId: string }>(
    'validation.resolution.invalidConditionReplacementReference',
    ({ conditionId }) =>
      `Condition replacement must reference an earlier condition on the first failure ("${conditionId}" was not found).`,
  ),
  methodIncompatibleWithSelectionMode: defineMessage<{
    compatibility: 'deferred' | 'unsupported'
    reasonCode: string
    methodKind: string
    selectionContext: string
  }>(
    'validation.resolution.methodIncompatibleWithSelectionMode',
    ({ compatibility, methodKind, selectionContext }) => {
      const modeLabel =
        selectionContext === 'self-with-area'
          ? 'Self (with area)'
          : selectionContext === 'self-without-area'
            ? 'Self'
            : selectionContext
      if (compatibility === 'deferred') {
        return `Resolution method "${methodKind}" is not yet supported for selection mode "${modeLabel}".`
      }
      return `Resolution method "${methodKind}" is not compatible with selection mode "${modeLabel}".`
    },
  ),
}
