'use client'

import type { ReactNode } from 'react'

import { cn } from '../../../lib/utils'
import { Field, type FieldSize, useFieldRootContext } from './field.client'
import { wrapFieldAnatomyChrome } from './field-chrome-shell'
import { FieldLayout } from './field-layout'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import { FormField } from './form-field'
import type { FieldWidth } from './field-control.variants'
import type { FieldHintPosition, FieldLabelPosition } from './field.variants'
import type { FieldDigits } from './field-digit-metrics'
import type { FieldChromeProps } from './field-chrome.variants'
import type { FieldValidationProps } from './field-validation-props'
import { fieldReadOnlyValueClassName } from './field-read-only-value.variants'

export interface FieldReadOnlyValueProps {
  id?: string
  displayValue: string
  size?: FieldSize
  digits?: FieldDigits
  className?: string
  /** Associates the value with an external label (e.g. array item title). */
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  /** Screen-reader label when no visible `Field.Label` is rendered. */
  ariaLabel?: string
}

/**
 * Compact read-only value segment — use inside custom layouts or `FieldReadOnlyValueField`.
 * When used in a `FieldRow` via `FieldReadOnlyValueField`, the shared control band comes from
 * `FieldLayout` / `FormField` — do not wrap this span in a second band.
 */
export function FieldReadOnlyValue({
  id,
  displayValue,
  size = 'md',
  digits,
  className,
  ariaLabelledBy,
  ariaDescribedBy,
  ariaLabel,
}: FieldReadOnlyValueProps) {
  return (
    <span
      id={id}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      className={fieldReadOnlyValueClassName({ size, digits, className })}
    >
      {displayValue}
    </span>
  )
}

export interface FieldReadOnlyValueFieldProps extends FieldValidationProps, FieldChromeProps {
  id: string
  label: string
  displayValue: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  /**
   * Accepted so field config can pass `required`. The value is not an input, so the
   * marker and programmatic required state stay off.
   */
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  digits?: FieldDigits
  labelPosition?: FieldLabelPosition
  className?: string
  /** Renders inside the control band beside the read-only value (e.g. Change). */
  controlEnd?: ReactNode
}

function FieldReadOnlyDescribedValue(props: Omit<FieldReadOnlyValueProps, 'ariaDescribedBy'>) {
  const { describedBy } = useFieldRootContext('FieldReadOnlyValueField')
  return <FieldReadOnlyValue {...props} ariaDescribedBy={describedBy} />
}

/** Labelled read-only field — mirrors `SelectField` anatomy without an editable control. */
export function FieldReadOnlyValueField({
  id,
  label,
  displayValue,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  info,
  width,
  size = 'md',
  digits,
  labelPosition,
  className,
  chrome,
  controlEnd,
}: FieldReadOnlyValueFieldProps) {
  const labelId = `${id}-label`
  const valueNode = (
    <FieldReadOnlyDescribedValue
      id={controlEnd ? undefined : id}
      displayValue={displayValue}
      size={size}
      digits={digits}
      className={className}
      ariaLabelledBy={label.trim() ? labelId : undefined}
      ariaLabel={label.trim() ? label : displayValue}
    />
  )
  const controlBody = controlEnd ? (
    <div className={cn('flex w-full min-w-0 items-center gap-2')}>
      <div className="min-w-0">{valueNode}</div>
      {controlEnd}
    </div>
  ) : (
    valueNode
  )

  if (labelPosition === 'settings') {
    return (
      <FormField
        id={id}
        label={label}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        info={info}
        width={width}
        size={size}
        labelPosition="settings"
        chrome={chrome}
      >
        {valueNode}
      </FormField>
    )
  }

  return wrapFieldAnatomyChrome({
    chrome,
    size,
    children: (
      <Field.Root
        id={id}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        width={width}
        size={size}
        anatomy={Boolean(label.trim())}
      >
        {label.trim() ? (
          <FieldLayout
            wrapControl={false}
            label={<FormFieldLabel id={labelId} label={label} info={info} />}
            control={<Field.Control>{controlBody}</Field.Control>}
            size={size}
          />
        ) : (
          <>
            {valueNode}
            <Field.Error />
          </>
        )}
      </Field.Root>
    ),
  })
}
