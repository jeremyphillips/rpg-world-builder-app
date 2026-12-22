import { createElement, type ReactNode } from 'react'

import { FieldLabelActions } from '../../components/field/anatomy/field-label-actions.client'
import type { FieldSize } from '../../components/field/anatomy/field.client'
import {
  pickFieldChromeProps,
  type FieldChrome,
  type FieldChromeProps,
} from '../../components/field/anatomy/field-chrome.variants'
import type { FieldWidth } from '../../components/field/anatomy/field-control.variants'
import type { FieldHintPosition } from '../../components/field/anatomy/field.variants'
import type { FieldLabelPresentationProps } from '../../components/field/anatomy/field-label-props'
import type { FieldValidationProps } from '../../components/field/anatomy/field-validation-props'
import type { FieldLabelActionConfig } from '../field-config/field-base.types'
import { resolveFieldLabelVisibility, type FieldLabelVisibility } from '../form-heading.lib'

export type FieldShellSource = {
  config: {
    label: string
    labelVisibility?: FieldLabelVisibility
    info?: ReactNode
    labelActions?: readonly FieldLabelActionConfig[]
    required?: boolean
    width?: FieldWidth
    disabled?: boolean
    chrome?: FieldChrome
  }
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  presentationSize: FieldSize
  controlSize: FieldSize
}

export type FieldShellOptions = {
  /** `both` passes presentation and control sizes. `presentation` passes `size` only. `none` omits both. */
  sizes: 'both' | 'presentation' | 'none'
  label: 'visible'
}

export type FieldShellProps = FieldLabelPresentationProps &
  FieldValidationProps &
  FieldChromeProps & {
    labelActions?: ReactNode
    id: string
    /** Set for controls that take `aria-label` when the visible label is empty. */
    'aria-label'?: string
    /** Set for controls that take `ariaLabel` when the visible label is empty. */
    ariaLabel?: string
    hint?: string
    hintPosition?: FieldHintPosition
    info?: ReactNode
    required?: boolean
    width?: FieldWidth
    disabled?: boolean
    size?: FieldSize
    controlSize?: FieldSize
  }

/** Shared leaf chrome. Callers add control-specific props beside this object. */
export function buildFieldShellProps(
  source: FieldShellSource,
  validation: FieldValidationProps,
  options: FieldShellOptions,
): FieldShellProps {
  const { config } = source
  const label = {
    label: config.label,
    labelVisibility: resolveFieldLabelVisibility(config),
  }
  const sizes =
    options.sizes === 'both'
      ? { size: source.presentationSize, controlSize: source.controlSize }
      : options.sizes === 'presentation'
        ? { size: source.presentationSize }
        : {}

  const labelActions =
    config.labelActions && config.labelActions.length > 0
      ? createElement(FieldLabelActions, {
          actions: config.labelActions,
          fieldSize: source.presentationSize,
        })
      : undefined

  return {
    id: source.id,
    ...label,
    labelActions,
    hint: source.hint,
    hintPosition: source.hintPosition,
    info: config.info,
    required: config.required,
    width: config.width,
    disabled: config.disabled,
    ...pickFieldChromeProps(config),
    ...sizes,
    ...validation,
  }
}
