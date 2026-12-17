'use client'

import * as React from 'react'

import { cn } from '../../../lib/utils'
import { useOptionalFieldDescribedBy, type FieldSize } from '../anatomy/field.client'
import { groupedEndLabelSegmentShellClasses } from '../primitives/select/select-compact-trigger.variants'
import { SelectLikeValueSlot } from '../primitives/select/select-like-trigger-slots.client'
import {
  joinedPairDividerVariants,
  joinedPairGroupVariants,
  joinedPairStartNumberWrapperVariants,
  joinedPairStartTextSegmentVariants,
  type JoinedPairGroupVariantProps,
} from './joined-pair-field.variants'
import {
  customJoinedPairSelection,
  isJoinedPairCustomAmountInBounds,
} from './joined-pair-field.lib'
import type {
  JoinedPairLabelOccupantProps,
  JoinedPairNumberOccupantProps,
  JoinedPairSelectOccupantProps,
} from './joined-pair-field.types'
import { Input } from '../primitives/input/input.client'
import { NumberInput } from '../primitives/number-input/number-input.client'
import {
  encodeSelectOptionValue,
  encodeStoredSelectOptionValue,
  resolveSelectOptionChange,
} from '../primitives/select/select-option-value.lib'
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '../primitives/select/select.client'
import { SelectOptionItem } from '../primitives/select/select-option-item.client'

function parseNumberValue(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const parsed = Number(raw)
  return Number.isNaN(parsed) ? undefined : parsed
}

export interface JoinedPairRootProps extends JoinedPairGroupVariantProps {
  /** Accessible name for the group when no visible label is present. */
  'aria-label'?: string
  'aria-labelledby'?: string
  children: React.ReactNode
  className?: string
}

function JoinedPairRoot({
  size = 'md',
  layout = 'intrinsic',
  invalid = false,
  disabled = false,
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: JoinedPairRootProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(joinedPairGroupVariants({ size, layout, invalid, disabled }), className)}
    >
      {children}
    </div>
  )
}

function JoinedPairDivider() {
  return <div aria-hidden className={joinedPairDividerVariants({ strength: 'primary' })} />
}

export function JoinedPairNumberOccupant({
  id,
  value,
  size,
  disabled,
  placeholder,
  min,
  max,
  step,
  digits,
  formatGrouped,
  required,
  hasError,
  describedBy,
  ariaLabel,
  onValueChange,
  onBlur,
}: JoinedPairNumberOccupantProps) {
  const fieldDescribedBy = useOptionalFieldDescribedBy()
  const resolvedDescribedBy = describedBy ?? fieldDescribedBy
  const displayValue = value ?? ''

  return (
    <>
      <label htmlFor={id} className="sr-only">
        {ariaLabel}
      </label>
      <div data-input-select-value className={joinedPairStartNumberWrapperVariants()}>
        <NumberInput
          id={id}
          grouped
          size={size}
          digits={digits}
          formatGrouped={formatGrouped}
          disabled={disabled}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          value={displayValue}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={resolvedDescribedBy}
          onChange={(event) => onValueChange(parseNumberValue(event.target.value))}
          onBlur={onBlur}
          className="rounded-l-md rounded-r-none"
        />
      </div>
    </>
  )
}

export function JoinedPairTextStartOccupant({
  id,
  value,
  size,
  disabled,
  placeholder,
  required,
  hasError,
  describedBy,
  ariaLabel,
  onValueChange,
  onBlur,
}: {
  id: string
  value: string | number | undefined
  size: FieldSize
  disabled?: boolean
  placeholder?: string
  required?: boolean
  hasError?: boolean
  describedBy?: string
  ariaLabel: string
  onValueChange: (value: string) => void
  onBlur?: () => void
}) {
  const fieldDescribedBy = useOptionalFieldDescribedBy()
  const resolvedDescribedBy = describedBy ?? fieldDescribedBy
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {ariaLabel}
      </label>
      <Input
        id={id}
        data-input-select-value
        type="text"
        size={size}
        disabled={disabled}
        placeholder={placeholder}
        value={value ?? ''}
        required={required}
        aria-invalid={hasError || undefined}
        aria-describedby={resolvedDescribedBy}
        onChange={(event) => onValueChange(event.target.value)}
        onBlur={onBlur}
        className={joinedPairStartTextSegmentVariants({ size })}
      />
    </>
  )
}

const DISTANCE_CLEAR_OPTION = '__distance_clear__'
const DISTANCE_CUSTOM_OPTION = '__distance_custom__'

export function JoinedPairSelectOccupant({
  id,
  value,
  options,
  size,
  position,
  disabled,
  digits,
  sizingLabel,
  sizingLabels,
  placeholder,
  hasError,
  describedBy,
  ariaLabel,
  allowCustom = false,
  clearable = false,
  customMin = 1,
  customMax,
  onValueChange,
  onBlur,
}: JoinedPairSelectOccupantProps) {
  const fieldDescribedBy = useOptionalFieldDescribedBy()
  const resolvedDescribedBy = describedBy ?? fieldDescribedBy
  const [editingCustom, setEditingCustom] = React.useState(false)
  const [draft, setDraft] = React.useState<number | undefined | null>(null)
  const displayOptions = React.useMemo(() => {
    const next = [...options]
    if (typeof value === 'number' && !next.some((option) => option.value === value)) {
      next.push({ value, label: String(value) })
    }
    if (clearable) next.unshift({ value: DISTANCE_CLEAR_OPTION, label: '—' })
    if (allowCustom) next.push({ value: DISTANCE_CUSTOM_OPTION, label: 'Custom' })
    return next
  }, [allowCustom, clearable, options, value])
  const encodedValue = encodeStoredSelectOptionValue(value, displayOptions)
  const hideCaret = position === 'end' && displayOptions.length <= 1

  if (editingCustom && allowCustom && position === 'start') {
    const shown = draft === null ? (typeof value === 'number' ? value : undefined) : draft
    return (
      <JoinedPairNumberOccupant
        id={id}
        ariaLabel={ariaLabel}
        value={shown}
        size={size}
        disabled={disabled}
        placeholder={placeholder}
        min={customMin}
        max={customMax}
        digits={digits}
        hasError={hasError}
        describedBy={resolvedDescribedBy}
        onValueChange={(next) => {
          if (next !== undefined && isJoinedPairCustomAmountInBounds(next, customMin, customMax)) {
            setDraft(null)
            onValueChange(next)
            return
          }
          setDraft(next)
        }}
        onBlur={() => {
          setEditingCustom(false)
          setDraft(null)
          onBlur?.()
        }}
      />
    )
  }

  function handleChange(nextEncoded: string) {
    const resolved = resolveSelectOptionChange(nextEncoded, displayOptions)
    if (resolved === DISTANCE_CLEAR_OPTION) {
      onValueChange(undefined)
      return
    }
    if (resolved === DISTANCE_CUSTOM_OPTION) {
      const selection = customJoinedPairSelection({
        value,
        options,
        customMin,
        customMax,
      })
      if ('write' in selection) onValueChange(selection.write)
      setDraft(null)
      setEditingCustom(true)
      return
    }
    onValueChange(resolved)
  }

  return (
    <>
      <label htmlFor={id} className="sr-only">
        {ariaLabel}
      </label>
      <Select value={encodedValue} onValueChange={handleChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          size={size}
          grouped
          groupedPosition={position}
          digits={digits}
          sizingLabel={sizingLabel}
          sizingLabels={sizingLabels}
          hideCaret={hideCaret}
          aria-invalid={hasError || undefined}
          aria-describedby={resolvedDescribedBy}
          onBlur={onBlur}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {displayOptions.map((option) => (
            <SelectOptionItem
              key={encodeSelectOptionValue(option.value)}
              option={{
                label: option.label,
                value: String(option.value),
                disabled: option.disabled,
                disabledReason: option.disabledReason,
                trailing: option.trailing,
              }}
              itemValue={encodeSelectOptionValue(option.value)}
            />
          ))}
        </SelectContent>
      </Select>
    </>
  )
}

export function JoinedPairLabelOccupant({ text, ariaLabel, size }: JoinedPairLabelOccupantProps) {
  return (
    <>
      <span className="sr-only">
        {ariaLabel}: {text}
      </span>
      <span aria-hidden className={groupedEndLabelSegmentShellClasses(size)}>
        <SelectLikeValueSlot size={size} position="end">
          {text}
        </SelectLikeValueSlot>
      </span>
    </>
  )
}

export const JoinedPair = {
  Root: JoinedPairRoot,
  Divider: JoinedPairDivider,
  NumberOccupant: JoinedPairNumberOccupant,
  TextStartOccupant: JoinedPairTextStartOccupant,
  SelectOccupant: JoinedPairSelectOccupant,
  LabelOccupant: JoinedPairLabelOccupant,
}
