'use client'

import { JoinedPair } from '../../../components/field/joined-pair-field/joined-pair-field.client'
import { assertAllowedJoinedPairComposition } from '../../../components/field/joined-pair-field/joined-pair-field.lib'
import type {
  JoinedPairEndOccupantConfig,
  JoinedPairStartOccupantConfig,
} from '../../../components/field/joined-pair-field/joined-pair-field.types'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import type { FieldDigits } from '../../../components/field/anatomy/field-digit-metrics'
import type { TypedSelectOption } from '../../../components/field/primitives/select/select-option-value.lib'

export type JoinedPairControlAdapterStartSelect = {
  kind: 'select'
  id: string
  value: string | number | undefined
  options: readonly TypedSelectOption[]
  digits?: FieldDigits
  sizingLabel?: string
  sizingLabels?: readonly string[]
  placeholder?: string
  ariaLabel: string
  hasError?: boolean
  describedBy?: string
  allowCustom?: boolean
  clearable?: boolean
  customMin?: number
  customMax?: number
  onChange: (value: string | number | undefined) => void
  onBlur?: () => void
}

export type JoinedPairControlAdapterStartNumber = {
  kind: 'number'
  id: string
  value: number | undefined
  min?: number
  max?: number
  digits?: FieldDigits
  ariaLabel: string
  hasError?: boolean
  describedBy?: string
  onChange: (value: number | undefined) => void
  onBlur?: () => void
}

export type JoinedPairControlAdapterEndSelect = {
  kind: 'select'
  id: string
  value: string | number | undefined
  options: readonly TypedSelectOption[]
  digits?: FieldDigits
  sizingLabel?: string
  sizingLabels?: readonly string[]
  placeholder?: string
  ariaLabel: string
  hasError?: boolean
  describedBy?: string
  onChange: (value: string | number | undefined) => void
  onBlur?: () => void
}

export type JoinedPairControlAdapterProps = {
  labelId: string
  controlSize: FieldSize
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  start: JoinedPairControlAdapterStartSelect | JoinedPairControlAdapterStartNumber
  end:
    | JoinedPairControlAdapterEndSelect
    | {
        kind: 'label'
        text: string
        ariaLabel: string
      }
  startOccupant: JoinedPairStartOccupantConfig
  endOccupant: JoinedPairEndOccupantConfig
}

/** Joined-pair interactive chrome only — no field shell or message regions. */
export function JoinedPairControlAdapter({
  labelId,
  controlSize,
  disabled,
  required,
  invalid,
  start,
  end,
  startOccupant,
  endOccupant,
}: JoinedPairControlAdapterProps) {
  assertAllowedJoinedPairComposition({ start: startOccupant, end: endOccupant })
  const hasError = Boolean(invalid)
  const startHasError = start.hasError ?? hasError
  const endHasError = end.kind === 'label' ? hasError : (end.hasError ?? hasError)

  return (
    <JoinedPair.Root
      layout="intrinsic"
      size={controlSize}
      invalid={hasError}
      disabled={disabled}
      aria-labelledby={labelId}
    >
      {start.kind === 'number' ? (
        <JoinedPair.NumberOccupant
          id={start.id}
          ariaLabel={start.ariaLabel}
          value={start.value}
          size={controlSize}
          disabled={disabled}
          required={required}
          min={start.min}
          max={start.max}
          digits={start.digits}
          hasError={startHasError}
          describedBy={start.describedBy}
          onValueChange={start.onChange}
          onBlur={start.onBlur}
        />
      ) : (
        <JoinedPair.SelectOccupant
          id={start.id}
          ariaLabel={start.ariaLabel}
          value={start.value}
          options={start.options}
          size={controlSize}
          position="start"
          disabled={disabled}
          digits={start.digits}
          sizingLabel={start.sizingLabel}
          sizingLabels={start.sizingLabels}
          placeholder={start.placeholder}
          hasError={startHasError}
          describedBy={start.describedBy}
          allowCustom={start.allowCustom}
          clearable={start.clearable}
          customMin={start.customMin}
          customMax={start.customMax}
          onValueChange={start.onChange}
          onBlur={start.onBlur}
        />
      )}

      <JoinedPair.Divider />

      {end.kind === 'label' ? (
        <JoinedPair.LabelOccupant text={end.text} ariaLabel={end.ariaLabel} size={controlSize} />
      ) : (
        <JoinedPair.SelectOccupant
          id={end.id}
          ariaLabel={end.ariaLabel}
          value={end.value}
          options={end.options}
          size={controlSize}
          position="end"
          disabled={disabled}
          digits={end.digits}
          sizingLabel={end.sizingLabel}
          sizingLabels={end.sizingLabels}
          placeholder={end.placeholder}
          hasError={endHasError}
          describedBy={end.describedBy}
          onValueChange={end.onChange}
          onBlur={end.onBlur}
        />
      )}
    </JoinedPair.Root>
  )
}
