'use client'

import type { ComponentProps, ReactNode } from 'react'

import { useFieldRowParticipation } from '../anatomy/field-row-anatomy.context'
import { Field, type FieldSize } from '../anatomy/field.client'
import { type CheckboxOption } from '../../choice/checkbox-option.client'
import type { CheckboxOptionShell } from '../../choice/checkbox-option.client'
import {
  fieldSizeToOptionTypographyScale,
  type CheckboxOptionScale,
} from '../../choice/checkbox-option.lib'
import { choiceOptionLabelClassName } from '../../choice/choice-option-typography.lib'
import { type FieldHintPosition } from '../anatomy/field.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { resolveFieldPresentation } from '../groups/field-row-presentation.lib'
import { FieldLabelRegion, FieldMessageRegion } from '../anatomy/field-anatomy-regions'
import { FieldPresenceHeadingLabel } from '../../../form/renderers/presence/build-field-presence-regions'
import { CheckboxFieldOptionLabel } from './checkbox-field-option-label'
import {
  buildCheckboxFieldLabelNode,
  CheckboxFieldInlineToggle,
} from './checkbox-field-inline.client'

import { FieldChromeShell } from '../anatomy/field-chrome-shell'
import { hasActiveFieldChrome, type FieldChromeProps } from '../anatomy/field-chrome.variants'
import { resolveFieldAnatomyWidth } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'
import type { ChoiceTone } from '../../choice/choice-control.styles'
export interface CheckboxFieldProps
  extends
    Omit<ComponentProps<typeof CheckboxOption>, 'id' | 'label' | 'size' | 'hint'>,
    FieldValidationProps,
    FieldChromeProps,
    FieldLabelPresentationProps {
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  shell?: CheckboxOptionShell
  tone?: ChoiceTone
  /** Explicit outlined-shell scale — card density still follows the CSS cascade. */
  optionSize?: CheckboxOptionScale
  labelActions?: React.ReactNode
}

/** A single checkbox with an inline option label, bound to the compound `Field`. */
export function CheckboxField({
  id,
  label,
  labelVisibility = 'visible',
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  info,
  required,
  width,
  size = 'md',
  controlSize,
  chrome,
  shell,
  tone,
  optionSize,
  labelActions,
  ...checkboxProps
}: CheckboxFieldProps) {
  const inAnatomyRow = useFieldRowParticipation()
  const resolvedHintPosition = inAnatomyRow ? 'below-control' : (hintPosition ?? 'below-label')
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const presentation = resolveFieldPresentation({
    size,
    controlSize,
    labelLayout: 'inline',
    controlBand: inAnatomyRow ? 'single-line' : 'content-sized',
  })
  const outlined = shell === 'outlined'
  const showHintInLabelColumn = !inAnatomyRow && resolvedHintPosition === 'below-label'
  const showHintInMessageRegion = inAnatomyRow || resolvedHintPosition === 'below-control'

  const optionScale = optionSize ?? fieldSizeToOptionTypographyScale(controlSize ?? size)
  const optionLabelClassName = choiceOptionLabelClassName(optionScale, 'ui-checkbox-option__label')
  const optionLabel = (
    <CheckboxFieldOptionLabel label={label} labelVisibility={labelVisibility} required={required} />
  )
  const baseLabelNode = buildCheckboxFieldLabelNode({
    id,
    label,
    labelVisibility,
    required,
    info,
    optionLabelClassName,
  })
  const labelNode = labelActions ? (
    <FieldPresenceHeadingLabel size={size} nameCluster={baseLabelNode} actions={labelActions} />
  ) : (
    baseLabelNode
  )

  const regions = (
    <>
      {inAnatomyRow ? <FieldLabelRegion size={size} /> : null}
      <CheckboxFieldInlineToggle
        id={id}
        optionLabel={optionLabel}
        labelNode={labelNode}
        outlined={outlined}
        shell={shell}
        tone={tone}
        optionSize={optionSize}
        invalid={invalid}
        error={error}
        required={required}
        showHintInLabelColumn={showHintInLabelColumn}
        controlBand={inAnatomyRow ? 'single-line' : 'content-sized'}
        controlBandClassName={presentation.controlBandClassName}
        {...checkboxProps}
      />
      {inAnatomyRow || showHintInMessageRegion || Boolean(error) ? (
        <FieldMessageRegion size={size}>
          {showHintInMessageRegion ? <Field.Hint /> : null}
          <Field.Error />
        </FieldMessageRegion>
      ) : null}
    </>
  )

  const columnRoot = (
    <Field.Root
      id={id}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={resolvedHintPosition}
      required={required}
      width={rootWidth}
      size={size}
      controlSize={controlSize}
      labelVisibility={labelVisibility}
      anatomy
    >
      {regions}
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
