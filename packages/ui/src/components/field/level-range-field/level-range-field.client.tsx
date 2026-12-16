'use client'

import { useMemo, type ReactNode } from 'react'

import type { FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'
import type { FieldDigits } from '../anatomy/field-digit-metrics'
import { Field } from '../anatomy/field.client'
import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import { resolveFieldAnatomyWidth, type FieldChrome } from '../anatomy/field-chrome.variants'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../primitives/select/select.client'
import type { FieldOption } from '../../../form/field-config/field-options'
import { flattenSelectFieldOptions } from '../../../form/field-config/field-options'
import {
  InlineSentenceConnector,
  InlineSentenceRow,
} from '../inline-sentence-field/inline-sentence-row'

export interface LevelRangeFieldProps {
  id: string
  label: string
  minId: string
  maxId: string
  minValue?: number
  maxValue?: number
  minOptions: FieldOption[]
  maxOptions: FieldOption[]
  connector?: string
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  controlSize?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  digits?: FieldDigits
  onMinChange?: (value: number) => void
  onMaxChange?: (value: number) => void
  onMinBlur?: () => void
  onMaxBlur?: () => void
}

function renderOptions(options: FieldOption[]) {
  return options.map((option) => (
    <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
      {option.label}
    </SelectItem>
  ))
}

/** Inline min/max level selects joined by a connector (`1 through 20`). */
export function LevelRangeField({
  id,
  label,
  minId,
  maxId,
  minValue,
  maxValue,
  minOptions,
  maxOptions,
  connector = 'through',
  error,
  hint,
  hintPosition,
  info,
  required,
  disabled,
  size = 'md',
  controlSize,
  width,
  chrome,
  labelVisibility = 'visible',
  digits = 2,
  onMinChange,
  onMaxChange,
  onMinBlur,
  onMaxBlur,
}: LevelRangeFieldProps) {
  const minString = minValue !== undefined ? String(minValue) : undefined
  const maxString = maxValue !== undefined ? String(maxValue) : undefined
  const minOptionNodes = useMemo(() => renderOptions(minOptions), [minOptions])
  const maxOptionNodes = useMemo(() => renderOptions(maxOptions), [maxOptions])
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const controlScale = controlSize ?? size

  return wrapFieldAnatomyChrome({
    chrome,
    size,
    children: (
      <Field.Root
        id={id}
        error={error}
        hint={hint}
        hintPosition={hintPosition}
        required={required}
        width={rootWidth}
        size={size}
        controlSize={controlScale}
        labelVisibility={labelVisibility}
        anatomy
      >
        <FieldLayout
          wrapControl={false}
          size={size}
          label={
            <FormFieldLabel id={`${id}-label`} label={label} info={info} required={required} />
          }
          control={
            <InlineSentenceRow>
              <label htmlFor={minId} className="sr-only">
                {label} minimum
              </label>
              <Select
                value={minString}
                onValueChange={(next) => onMinChange?.(Number(next))}
                disabled={disabled}
              >
                <Field.Control>
                  <SelectTrigger
                    id={minId}
                    digits={digits}
                    aria-invalid={error ? true : undefined}
                    onBlur={onMinBlur}
                  >
                    <SelectValue placeholder="Min" />
                  </SelectTrigger>
                </Field.Control>
                <SelectContent>{minOptionNodes}</SelectContent>
              </Select>

              <InlineSentenceConnector size={size}>{connector}</InlineSentenceConnector>

              <label htmlFor={maxId} className="sr-only">
                {label} maximum
              </label>
              <Select
                value={maxString}
                onValueChange={(next) => onMaxChange?.(Number(next))}
                disabled={disabled}
              >
                <Field.Control>
                  <SelectTrigger
                    id={maxId}
                    digits={digits}
                    aria-invalid={error ? true : undefined}
                    onBlur={onMaxBlur}
                  >
                    <SelectValue placeholder="Max" />
                  </SelectTrigger>
                </Field.Control>
                <SelectContent>{maxOptionNodes}</SelectContent>
              </Select>
            </InlineSentenceRow>
          }
        />
      </Field.Root>
    ),
  })
}

export { flattenSelectFieldOptions }
