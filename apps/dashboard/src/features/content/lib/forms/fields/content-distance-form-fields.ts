import { AREA_GEOMETRY_DISTANCE_FEET, getDistanceUnitAbbrev } from '@rpg/contracts'
import type { NumberInputDigits } from '@rpg/ui'
import type { FieldConfig, FieldVisibility, JoinedPairFieldConfig } from '@rpg/ui/form'

export const DISTANCE_FEET_UNIT_LABEL = getDistanceUnitAbbrev('ft')

export const DISTANCE_MILE_UNIT_LABEL = 'mile'

/** Select options for a preset list of whole distances. */
export function distanceAmountOptions(amounts: readonly number[]) {
  return amounts.map((amount) => ({
    value: amount,
    label: String(amount),
  }))
}

export function distanceJoinedPairField(options: {
  amountName: string
  label: string
  presets: readonly number[]
  /** Bound unit path. Omit for a fixed feet label. */
  unitName?: string
  unitOptions?: readonly { value: string; label: string }[]
  /** Start-select options for each unit value. Used with `unitName`. */
  presetsByUnit?: JoinedPairFieldConfig['presetsByUnit']
  allowCustom?: boolean
  clearable?: boolean
  clearAmountWhenUnitChanges?: boolean
  /** Fixed end label. Defaults to feet. Ignored when `unitName` is set. */
  fixedUnitLabel?: string
  customMin?: number
  customMax?: number
  required?: boolean
  hint?: JoinedPairFieldConfig['hint']
  width?: JoinedPairFieldConfig['width']
  visibility?: JoinedPairFieldConfig['visibility']
  digits?: 2 | 3
}): JoinedPairFieldConfig {
  const digits = options.digits ?? 3
  const unitOptions = options.unitOptions ?? []
  const end =
    options.unitName && unitOptions.length > 0
      ? {
          kind: 'select' as const,
          name: options.unitName,
          options: [...unitOptions],
          defaultValue: unitOptions[0]?.value,
          sizingLabels: unitOptions.map((unit) => unit.label),
          ariaLabel: `${options.label} unit`,
        }
      : {
          kind: 'label' as const,
          text: options.fixedUnitLabel ?? DISTANCE_FEET_UNIT_LABEL,
          ariaLabel: `${options.label} unit`,
        }

  return {
    type: 'joinedPair',
    label: options.label,
    width: options.width ?? 'auto',
    required: options.required,
    hint: options.hint,
    visibility: options.visibility,
    presetsByUnit: options.presetsByUnit,
    clearAmountWhenUnitChanges: options.clearAmountWhenUnitChanges,
    start: {
      kind: 'select',
      name: options.amountName,
      options: distanceAmountOptions(options.presets),
      digits,
      allowCustom: options.allowCustom,
      clearable: options.clearable,
      customMin: options.customMin,
      customMax: options.customMax,
      ariaLabel: `${options.label} value`,
    },
    end,
  }
}

/** Area geometry dimension control with feet presets and contract unit chrome. */
export function areaGeometryDistanceField(options: {
  name: string
  label: string
  required?: boolean
  valueDigits?: NumberInputDigits
  width?: FieldConfig['width']
  visibility?: FieldVisibility
}): JoinedPairFieldConfig {
  const digits = options.valueDigits === 2 ? 2 : 3
  return distanceJoinedPairField({
    amountName: `${options.name}.value`,
    unitName: `${options.name}.unit`,
    label: options.label,
    presets: AREA_GEOMETRY_DISTANCE_FEET,
    unitOptions: [{ value: 'ft', label: getDistanceUnitAbbrev('ft') }],
    allowCustom: true,
    required: options.required,
    digits,
    customMin: 0.5,
    width: options.width ?? 'auto',
    visibility: options.visibility,
  })
}
