import { resolutionEffectIdSchema, supportsPartialApplicationForEffectKind } from '@rpg/contracts'
import type { ResolutionOutcomeResult } from '@rpg/contracts'
import type { FieldConfig, FieldOption, FormItem } from '@rpg/ui/form'

import { defaultApplicationAmountForOutcome } from './resolution-effect-validity.lib'
import {
  findResolutionEffectById,
  formatEffectReferenceTitle,
  resolveEffectReferenceById,
} from './resolution-effect-reference.lib'
import {
  RESOLUTION_OUTCOME_AMOUNT_OPTIONS,
  spellOutcomeAmountOptionsExcludingNone,
} from './resolution-form-option-maps'
import type {
  ResolutionEffectFormItem,
  ResolutionOutcomeEffectReferenceFormItem,
} from './resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from './resolution-form-values'

const RESOLUTION_EFFECTS_FIELD = `${RESOLUTION_FIELD_NAME}.effects` as const

/** Row-scoped library watch key aligned with spell outcome `filterSelect.dependsOn`. */
export const OUTCOME_APPLICATION_LIBRARY_DEPENDS_ON = '../../../../effects' as const

/** Leaf fields for resolver field-order and custom outcome rows. */
export const outcomeApplicationEffectIdField = {
  type: 'text',
  name: 'effectId',
  label: 'Effect',
  labelVisibility: 'srOnly',
  width: 'full',
} satisfies FieldConfig

export const outcomeApplicationAmountField = {
  type: 'select',
  name: 'amount',
  label: 'Amount',
  labelVisibility: 'srOnly',
  options: RESOLUTION_OUTCOME_AMOUNT_OPTIONS,
  width: 'lg',
  presentation: {
    readOnlyWhen: ({ options }) => options.length === 1,
  },
} satisfies FieldConfig

export function outcomeApplicationsResolverItemFields(): FormItem[] {
  return [outcomeApplicationEffectIdField, outcomeApplicationAmountField]
}

export function formatOutcomeApplicationRowLabel(
  effects: readonly ResolutionEffectFormItem[],
  application: ResolutionOutcomeEffectReferenceFormItem,
): string {
  return formatEffectReferenceTitle(resolveEffectReferenceById(effects, application.effectId))
}

export function createOutcomeApplicationAppendValue(
  effectId: string,
  outcomeResult: ResolutionOutcomeResult,
  effects: readonly ResolutionEffectFormItem[],
): ResolutionOutcomeEffectReferenceFormItem {
  const effect = findResolutionEffectById(effects, effectId)
  const amount = effect ? defaultApplicationAmountForOutcome(effect, outcomeResult) : 'full'

  return {
    kind: 'effect-reference' as const,
    effectId: resolutionEffectIdSchema.parse(effectId),
    amount,
  }
}

export function amountOptionsForEffect(
  effect: ResolutionEffectFormItem | undefined,
): FieldOption[] {
  const spellOutcomeAmountOptions = spellOutcomeAmountOptionsExcludingNone()
  if (!effect || !supportsPartialApplicationForEffectKind(effect.kind)) {
    return spellOutcomeAmountOptions
      .filter((option) => option.value === 'full')
      .map((option) => ({
        ...option,
      }))
  }

  return spellOutcomeAmountOptions.map((option) => ({ ...option }))
}

export function outcomeApplicationsFieldPath(
  outcomeIndex: number,
): `${typeof RESOLUTION_FIELD_NAME}.outcomes.${number}.effects` {
  return `${RESOLUTION_FIELD_NAME}.outcomes.${outcomeIndex}.effects`
}

export function outcomeApplicationAmountOptions({
  arrayItems,
  rowIndex,
  fieldName,
  options,
  watchedValues,
}: {
  arrayItems: unknown[]
  rowIndex: number
  fieldName: string
  options: FieldOption[]
  watchedValues: Record<string, unknown>
}): FieldOption[] {
  if (fieldName !== 'amount') return [...options]

  const row = arrayItems[rowIndex] as ResolutionOutcomeEffectReferenceFormItem | undefined
  if (!row?.effectId) return [...options]

  const effects = (watchedValues[OUTCOME_APPLICATION_LIBRARY_DEPENDS_ON] ??
    watchedValues[RESOLUTION_EFFECTS_FIELD] ??
    []) as ResolutionEffectFormItem[]
  const effect = findResolutionEffectById(effects, row.effectId)
  const allowed = new Set(amountOptionsForEffect(effect).map((option) => option.value))
  return options.filter((option) => allowed.has(String(option.value)))
}
