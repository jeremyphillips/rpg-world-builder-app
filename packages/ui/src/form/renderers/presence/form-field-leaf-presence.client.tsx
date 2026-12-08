'use client'

import type { ReactElement } from 'react'

import { FormField } from '../../../components/ui/form-field'
import type { FieldChrome } from '../../../components/ui/field-chrome.variants'
import type { FieldSize } from '../../../components/ui/field.client'
import type { FieldWidth } from '../../../components/ui/field-control.variants'
import type { FieldHintPosition } from '../../../components/ui/field.variants'
import type { FieldLabelVisibility } from '../../form-heading.lib'
import type { FieldLabelPosition } from '../../../components/ui/field.variants'
import type { OptionalDisclosureConfig } from '../../field-config'
import type { optionalDisclosureShellProps } from '../../config/optional-disclosure-actions.lib'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { LeafFieldPresenceChromeState } from './use-leaf-field-presence-chrome.client'

export type FormFieldLeafPresenceShellProps = {
  id: string
  label: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  required?: boolean
  size?: FieldSize
  controlSize?: FieldSize
  width?: FieldWidth
  labelVisibility?: FieldLabelVisibility
  chrome?: FieldChrome
  controlBand?: 'single-line' | 'content-sized'
  labelPosition?: FieldLabelPosition
}

type FormFieldLeafPresenceProps = FormFieldLeafPresenceShellProps & {
  disclosure: OptionalDisclosureConfig
  presence: LeafFieldPresenceChromeState
  disclosureActions: ReturnType<typeof optionalDisclosureShellProps>
  /** Interactive control — mounted only while open (via `FormField` composition). */
  control: ReactElement
}

/** Thin delegate: `FormField` + `FieldLayout` own anatomy; presence fills regions. */
export function FormFieldLeafPresence({
  id,
  label,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  required,
  size = 'md',
  controlSize,
  width,
  labelVisibility = 'srOnly',
  chrome,
  controlBand = 'single-line',
  labelPosition,
  disclosure,
  presence,
  disclosureActions,
  control,
}: FormFieldLeafPresenceProps) {
  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open: presence.open,
    controlId: id,
    error,
    invalid,
    hint,
    hintPosition,
    describedBy,
  })

  return (
    <>
      <FormField
        id={id}
        label={label}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        required={required}
        size={size}
        controlSize={controlSize}
        width={width}
        labelVisibility={labelVisibility}
        chrome={chrome}
        controlBand={controlBand}
        labelPosition={labelPosition}
        leafPresence={{
          presence,
          disclosure,
          disclosureActions,
          feedback,
          control,
        }}
      >
        {control}
      </FormField>
      {presence.confirmDialog}
    </>
  )
}
