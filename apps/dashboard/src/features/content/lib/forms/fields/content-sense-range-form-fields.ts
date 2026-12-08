import { SENSE_RANGES, TELEPATHY_MILE_FEET } from '@rpg/contracts'
import type { JoinedPairFieldConfig } from '@rpg/ui/form'

import { senseRangeJoinedPairParts } from './sense-range-joined-pair-parts'

export const SENSE_RANGE_PLACEHOLDER = '—'

export const SENSE_RANGE_UNIT = 'ft' as const

export const SENSE_RANGE_UNIT_LABEL = 'ft.'

/** Shared amount options for grant senses and creature special senses. */
export const senseRangeAmountOptions = SENSE_RANGES.map((range) => ({
  value: range,
  label: String(range),
}))

/** Feet is the only sense-range unit. */
export const senseRangeUnitOptions = [
  { value: SENSE_RANGE_UNIT, label: SENSE_RANGE_UNIT_LABEL },
] as const

export const TELEPATHY_RANGE_UNITS = ['ft', 'mile'] as const

export type TelepathyRangeUnit = (typeof TELEPATHY_RANGE_UNITS)[number]

export const telepathyRangeUnitOptions = [
  { value: 'ft' satisfies TelepathyRangeUnit, label: SENSE_RANGE_UNIT_LABEL },
  { value: 'mile' satisfies TelepathyRangeUnit, label: 'mile' },
] as const

const TELEPATHY_MILE_AMOUNT_OPTIONS = [{ value: TELEPATHY_MILE_FEET, label: '1' }] as const

/** Amount options for the active telepathy unit. Feet matches sense ranges. */
export function telepathyRangeAmountOptions(unit: TelepathyRangeUnit) {
  return unit === 'mile' ? TELEPATHY_MILE_AMOUNT_OPTIONS : senseRangeAmountOptions
}

/** Reads a stored telepathy distance. An empty value stays on the feet unit. */
export function telepathyRangeFromFeet(feet: number | undefined): {
  amount: number | undefined
  unit: TelepathyRangeUnit
} {
  if (feet === TELEPATHY_MILE_FEET) return { amount: 1, unit: 'mile' }
  if (feet == null) return { amount: undefined, unit: 'ft' }
  return { amount: feet, unit: 'ft' }
}

/** Writes a telepathy amount and unit back to stored feet. */
export function feetFromTelepathyRange(
  amount: number | undefined,
  unit: TelepathyRangeUnit,
): number | undefined {
  if (amount == null) return undefined
  if (unit === 'mile') return TELEPATHY_MILE_FEET
  return amount
}

function telepathyPresentationStartAfterUnitChange(
  startValue: unknown,
  _previousUnit: string | number | undefined,
  nextUnit: string | number,
): unknown {
  const telepathy = typeof startValue === 'number' ? startValue : undefined
  if (nextUnit === 'mile') {
    if (telepathy === TELEPATHY_MILE_FEET) return startValue
    return TELEPATHY_MILE_FEET
  }
  if (nextUnit === 'ft' && telepathy === TELEPATHY_MILE_FEET) return undefined
  return startValue
}

/** Grant-row sense range — preset feet select with a feet unit select. */
/** Creature telepathy — persisted feet on `communication.telepathy`; unit is presentation-only. */
export function telepathyJoinedPairField(
  overrides?: Partial<JoinedPairFieldConfig>,
): JoinedPairFieldConfig {
  const feetPresets = telepathyRangeAmountOptions('ft')
  return {
    type: 'joinedPair',
    label: 'Range',
    width: 'auto',
    presetsByUnit: {
      ft: [...feetPresets],
      mile: [...TELEPATHY_MILE_AMOUNT_OPTIONS],
    },
    presentationEndSelect: {
      unitFromStart: (startValue) =>
        telepathyRangeFromFeet(typeof startValue === 'number' ? startValue : undefined).unit,
      startAfterUnitChange: telepathyPresentationStartAfterUnitChange,
    },
    start: {
      kind: 'select',
      name: 'communication.telepathy',
      options: feetPresets,
      placeholder: SENSE_RANGE_PLACEHOLDER,
      digits: 3,
      clearable: true,
      ariaLabel: 'Range value',
    },
    end: {
      kind: 'select',
      options: [...telepathyRangeUnitOptions],
      defaultValue: 'ft' satisfies TelepathyRangeUnit,
      sizingLabels: [SENSE_RANGE_UNIT_LABEL, 'mile'],
      ariaLabel: 'Range unit',
    },
    ...overrides,
  }
}

export function senseRangeJoinedPairField(
  overrides?: Partial<JoinedPairFieldConfig> & { amountName?: string },
): JoinedPairFieldConfig {
  const { amountName, ...rest } = overrides ?? {}
  const parts = senseRangeJoinedPairParts()
  return {
    type: 'joinedPair',
    label: 'Range',
    width: '1/3',
    start: {
      kind: 'select',
      name: amountName ?? 'senseRange',
      options: parts.amountOptions,
      placeholder: parts.placeholder,
      digits: parts.digits,
      ariaLabel: 'Range',
    },
    end: {
      kind: 'select',
      name: 'senseRangeUnit',
      options: parts.unitOptions,
      defaultValue: parts.unitDefault,
      sizingLabels: [parts.unitLabel],
      ariaLabel: 'Range unit',
    },
    ...rest,
  }
}

export { senseRangeJoinedPairParts } from './sense-range-joined-pair-parts'
