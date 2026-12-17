import type { ComponentProps, ReactNode } from 'react'

import { useFieldRowParticipation } from '../anatomy/field-row-anatomy.context'
import { Field, type FieldSize } from '../anatomy/field.client'
import { FieldLayout } from '../anatomy/field-layout'
import { FormField } from '../anatomy/form-field'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import { FieldChromeShell } from '../anatomy/field-chrome-shell'
import { hasActiveFieldChrome, type FieldChromeProps } from '../anatomy/field-chrome.variants'
import { resolveFieldAnatomyWidth } from '../anatomy/field-chrome.variants'
import { Switch } from '../../choice/switch.client'
import { type FieldHintPosition, type FieldLabelPosition } from '../anatomy/field.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { resolveFieldPresentation } from '../groups/field-row-presentation.lib'
import { FieldControlRegionParticipationMount } from '../anatomy/field-control-region-participation.client'
import { FieldLabelRegion, FieldMessageRegion } from '../anatomy/field-anatomy-regions'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'

export type SwitchLabelPosition = FieldLabelPosition | 'inline'

export interface SwitchFieldProps
  extends
    Omit<ComponentProps<typeof Switch>, 'id'>,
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
  /**
   * `inline` (default) — switch left, label right.
   * `above` — label over the switch.
   * `settings` — label + hint left, switch right (dense settings panels).
   */
  labelPosition?: SwitchLabelPosition
}

/** A labelled toggle switch bound to the compound `Field`. */
export function SwitchField({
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
  labelPosition = 'inline',
  chrome,
  ...switchProps
}: SwitchFieldProps) {
  const inAnatomyRow = useFieldRowParticipation()
  const resolvedHintPosition = inAnatomyRow ? 'below-control' : (hintPosition ?? 'below-label')
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)

  const labelNode = (
    <FormFieldLabel
      label={label}
      labelVisibility={labelVisibility}
      required={required}
      info={info}
      placement={labelPosition === 'inline' ? 'inlineSwitch' : undefined}
    />
  )

  if (labelPosition === 'settings') {
    return (
      <FormField
        id={id}
        label={label}
        labelVisibility={labelVisibility}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        info={info}
        required={required}
        width={rootWidth}
        size={size}
        controlSize={controlSize}
        labelPosition="settings"
        chrome={chrome}
      >
        <Switch {...switchProps} />
      </FormField>
    )
  }

  if (labelPosition === 'above') {
    const columnRoot = (
      <Field.Root
        id={id}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        required={required}
        width={rootWidth}
        size={size}
        controlSize={controlSize}
        labelVisibility={labelVisibility}
        anatomy
      >
        <FieldLayout
          label={labelNode}
          control={<Switch {...switchProps} />}
          size={size}
          controlSize={controlSize}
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

  const presentation = resolveFieldPresentation({
    size,
    controlSize,
    labelLayout: 'inline',
    controlBand: inAnatomyRow ? 'single-line' : 'content-sized',
  })

  const regions = (
    <>
      {/* Inline toggles keep the label beside the control; label region stays empty. */}
      {inAnatomyRow ? <FieldLabelRegion size={size} /> : null}
      <FieldControlRegionParticipationMount
        surface="anatomyRegion"
        controlBand={inAnatomyRow ? 'single-line' : 'content-sized'}
        control={<Switch {...switchProps} />}
        controlBandClassName={presentation.controlBandClassName}
        inlineToggle={{
          label: labelNode,
          hintBelowLabel: !inAnatomyRow ? <Field.Hint /> : undefined,
          placement: 'inlineSwitch',
        }}
      />
      {inAnatomyRow || resolvedHintPosition === 'below-control' || error || invalid ? (
        <FieldMessageRegion size={size}>
          {inAnatomyRow && <Field.Hint />}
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
