'use client'

import * as React from 'react'

import { Field, type FieldSize, useFieldRootContext } from '../anatomy/field.client'
import { type FieldWidth } from '../anatomy/field-control.variants'
import { resolveFieldAnatomyWidth, type FieldChrome } from '../anatomy/field-chrome.variants'
import { fieldAnatomyIds } from './choose-count-field.lib'
import { type FieldHintPosition } from '../anatomy/field.variants'
import { FieldRadiogroupLabel } from '../anatomy/field-label-content'
import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'

export interface ChooseCountFieldAnatomy {
  legendId: string
  chooseId: string
  hintId: string
  errorId: string
}

interface ChooseCountFieldShellProps {
  id: string
  label: string
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  children: (anatomy: ChooseCountFieldAnatomy) => React.ReactNode
}

/** Group shell for inline choose-count composites. The visible name is a field label, not a legend. */
export function ChooseCountFieldShell({
  id,
  label,
  error,
  hint,
  hintPosition = 'below-label',
  info,
  required,
  disabled,
  size = 'md',
  width = 'full',
  chrome,
  labelVisibility = 'visible',
  children,
}: ChooseCountFieldShellProps) {
  const { chooseId, hintId, errorId } = fieldAnatomyIds(id)
  const labelId = `${id}-label`
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)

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
        size={size}
        width={rootWidth}
        labelVisibility={labelVisibility}
        anatomy
      >
        <FieldLayout
          wrapControl={false}
          size={size}
          controlBand="content-sized"
          label={
            <FieldRadiogroupLabel
              id={labelId}
              label={label}
              required={required}
              info={info}
              size={size}
            />
          }
          control={
            <ChooseCountGroup labelId={labelId} disabled={disabled}>
              {children({ legendId: labelId, chooseId, hintId, errorId })}
            </ChooseCountGroup>
          }
        />
      </Field.Root>
    ),
  })
}

function ChooseCountGroup({
  labelId,
  disabled,
  children,
}: {
  labelId: string
  disabled?: boolean
  children: React.ReactNode
}) {
  const { describedBy, hasError } = useFieldRootContext('ChooseCountFieldShell')
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
      aria-disabled={disabled || undefined}
    >
      {children}
    </div>
  )
}
