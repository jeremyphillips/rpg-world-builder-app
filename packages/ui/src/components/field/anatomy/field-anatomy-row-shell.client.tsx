'use client'

import type { ReactNode } from 'react'

import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FieldRadiogroupLabel } from './field-label-content'
import type { FieldControlBand } from './field-control-band.variants'
import {
  hasActiveFieldChrome,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from './field-chrome.variants'
import { FieldChromeShell } from './field-chrome-shell'
import { Field, type FieldSize, useFieldRootContext } from './field.client'
import type { FieldWidth } from './field-control.variants'
import { FieldLayout } from './field-layout'
import type { FieldHintPosition } from './field.variants'

export type FieldAnatomyRowControlProps = {
  labelId: string | undefined
}

function FieldAnatomyRowControlGroup({
  labelId,
  showFieldLabel,
  children,
}: {
  labelId: string
  showFieldLabel: boolean
  children: ReactNode
}) {
  const { describedBy, hasError } = useFieldRootContext('FieldAnatomyRowShell')
  return (
    <div
      role="group"
      aria-labelledby={showFieldLabel ? labelId : undefined}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
    >
      {children}
    </div>
  )
}

export interface FieldAnatomyRowShellProps {
  id: string
  label: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  size?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  /** Default `content-sized` — use `single-line` for compact controls (select trigger, toggles). */
  controlBand?: FieldControlBand
  children: (props: FieldAnatomyRowControlProps) => ReactNode
}

/**
 * Stacked three-region anatomy for fields participating in a schema anatomy-grid row.
 * Replaces fieldset/legend shells so label / control / message tracks align with siblings.
 */
export function FieldAnatomyRowShell({
  id,
  label,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  info,
  required,
  size = 'md',
  width,
  chrome,
  labelVisibility = 'visible',
  controlBand = 'content-sized',
  children,
}: FieldAnatomyRowShellProps) {
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const labelId = `${id}-label`
  const showFieldLabel = label.trim().length > 0

  const columnRoot = (
    <Field.Root
      id={id}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      required={required}
      width={rootWidth}
      size={size}
      labelVisibility={labelVisibility}
      anatomy
    >
      <FieldLayout
        wrapControl={false}
        size={size}
        controlBand={controlBand}
        label={
          showFieldLabel ? (
            <FieldRadiogroupLabel
              id={labelId}
              label={label}
              required={required}
              info={info}
              size={size}
            />
          ) : null
        }
        control={
          <FieldAnatomyRowControlGroup labelId={labelId} showFieldLabel={showFieldLabel}>
            {children({ labelId: showFieldLabel ? labelId : undefined })}
          </FieldAnatomyRowControlGroup>
        }
      />
    </Field.Root>
  )

  return hasActiveFieldChrome(chrome) ? (
    <FieldChromeShell chrome={chrome} size={size}>
      {columnRoot}
    </FieldChromeShell>
  ) : (
    columnRoot
  )
}
