'use client'

import type { ReactElement, ReactNode } from 'react'

import {
  hasActiveFieldChrome,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from './field-chrome.variants'
import { FieldChromeShell } from './field-chrome-shell'
import type { FieldControlBand } from './field-control-band.variants'
import { Field, type FieldSize } from './field.client'
import { FieldLayout } from './field-layout'
import type { FieldLabelVisibility } from '../../form/form-heading.lib'
import { FormFieldLabel } from '../../form/presentation/form-field-label.client'
import {
  mapFormLabelPositionToLayout,
  resolveFieldLabelAlignClassName,
  resolveFieldPresentation,
} from './field-row-presentation.lib'
import {
  fieldLabelHintStackClasses,
  type FieldHintPosition,
  type FieldLabelPosition,
} from './field.variants'
import type { FieldWidth } from './field-control.variants'
import { cn } from '../../lib/utils'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import { FieldRecommendationFieldContent } from './field-recommendation-field-content.client'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import { showOwnedLabelSlot } from './owned-label-visibility.lib'
import { OptionalFieldDisclosure } from './optional-field-disclosure.client'
import type { FormFieldLeafPresenceParticipation } from '../../form/renderers/presence/form-field-leaf-presence.types'

export interface FormFieldProps {
  id: string
  label: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  /** Info icon rendered inside the hint element. */
  hintIcon?: 'info'
  recommendation?: FieldLayoutRecommendation | null
  /** Optional info-icon content rendered as an `[i]` tooltip beside the label. */
  info?: ReactNode
  required?: boolean
  size?: FieldSize
  controlSize?: FieldSize
  width?: FieldWidth
  /** @default 'visible' */
  labelVisibility?: FieldLabelVisibility
  /** `above` (default) — label over control. `settings` — label + hint left, control right. */
  labelPosition?: FieldLabelPosition
  chrome?: FieldChrome
  /** Default `single-line`. Use `content-sized` for multiline / compound shells. */
  controlBand?: FieldControlBand
  children: ReactElement
  /** Optional leaf disclosure chrome — participates in this `FormField` + `FieldLayout` shell. */
  leafPresence?: FormFieldLeafPresenceParticipation
}

const labelNode = (label: string, info?: ReactNode, required?: boolean) => {
  if (!label.trim()) return null
  return <FormFieldLabel label={label} info={info} required={required} />
}

function FormFieldSettingsRoot({
  id,
  label,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  hintIcon,
  info,
  required,
  size,
  controlSize,
  width,
  labelVisibility,
  chrome,
  controlBand,
  headerHasVisibleContent,
  recommendation,
  children,
}: Omit<FormFieldProps, 'labelPosition'> & {
  headerHasVisibleContent: boolean
  recommendation: FieldLayoutRecommendation | null
}) {
  const presentation = resolveFieldPresentation({
    size: size ?? 'md',
    controlSize,
    labelLayout: headerHasVisibleContent ? mapFormLabelPositionToLayout('settings') : 'hidden',
    controlBand,
  })
  const ownedLabel = labelNode(label, info, required)
  const hintBelowControl = Boolean(hint) && (hintPosition ?? 'below-label') === 'below-control'
  const settingsRow = headerHasVisibleContent ? (
    <div
      data-field-align=""
      className={cn(resolveFieldLabelAlignClassName('settings', size ?? 'md'))}
    >
      <div className={presentation.groupClassName}>
        <div className={fieldLabelHintStackClasses}>
          {ownedLabel}
          <Field.Hint />
          {recommendation ? (
            <FieldRecommendationFieldContent recommendation={recommendation} />
          ) : null}
        </div>
        <div className={presentation.controlBandClassName}>
          <Field.Control>{children}</Field.Control>
        </div>
      </div>
    </div>
  ) : (
    <>
      <div className={presentation.controlBandClassName}>
        {ownedLabel}
        <Field.Control>{children}</Field.Control>
      </div>
      {hintBelowControl ? <Field.Hint /> : null}
    </>
  )
  const chromedRow = hasActiveFieldChrome(chrome) ? (
    <FieldChromeShell chrome={chrome} size={size}>
      {settingsRow}
      <Field.Error />
    </FieldChromeShell>
  ) : (
    <>
      {settingsRow}
      <Field.Error />
    </>
  )

  return (
    <Field.Root
      id={id}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      hintIcon={hintIcon}
      required={required}
      size={size}
      controlSize={controlSize}
      width={width}
      labelVisibility={labelVisibility}
    >
      {chromedRow}
    </Field.Root>
  )
}

/**
 * Prop-based shim over the compound `Field`: label (+ optional `[i]` info
 * tooltip), a single control, and inline hint/error. Use this (or the typed
 * wrappers built on it) for standard fields; reach for `Field.*` directly when
 * a layout needs custom composition.
 */
export function FormField({
  id,
  label,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  hintIcon,
  recommendation,
  info,
  required,
  size = 'md',
  controlSize,
  width,
  labelVisibility = 'visible',
  labelPosition = 'above',
  chrome,
  controlBand = 'single-line',
  children,
  leafPresence,
}: FormFieldProps) {
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const resolvedRecommendation = resolveFieldLayoutRecommendation(hintPosition, recommendation)
  const hintInHeader = Boolean(hint) && (hintPosition ?? 'below-label') !== 'below-control'
  const headerHasVisibleContent =
    showOwnedLabelSlot({
      labelVisibility,
      hintInLabelSlot: hintInHeader,
      hasInfo: Boolean(info),
    }) || Boolean(resolvedRecommendation)

  if (leafPresence) {
    const { presence, disclosure, disclosureActions, feedback } = leafPresence
    const control = leafPresence.control ?? children
    const open = presence.open
    return (
      <Field.Root
        id={id}
        error={open ? (feedback.controlError ? undefined : error) : error}
        invalid={invalid}
        describedBy={open ? (feedback.controlDescribedBy ?? describedBy) : describedBy}
        hint={open ? feedback.controlHint : hint}
        hintPosition={open && feedback.controlHint ? 'below-label' : hintPosition}
        hintIcon={hintIcon}
        required={required}
        size={size}
        controlSize={controlSize}
        width={rootWidth}
        labelVisibility={labelVisibility}
        anatomy
      >
        <OptionalFieldDisclosure
          participateInParentFieldLayout
          controlId={id}
          fieldLabel={label}
          open={open}
          onOpenChange={presence.handleOpenChange}
          onRemove={presence.attemptRemove}
          size={size}
          controlSize={controlSize}
          labeled={disclosure.labeled}
          summary={presence.summary ?? presence.collapsedSummary}
          sourcePreview={presence.sourcePreview}
          addDisabled={presence.addDisabled}
          hint={open ? (feedback.disclosureHint ?? feedback.controlHint) : feedback.disclosureHint}
          error={feedback.disclosureError}
          {...disclosureActions}
        >
          {open ? control : null}
        </OptionalFieldDisclosure>
      </Field.Root>
    )
  }

  if (labelPosition === 'settings') {
    return (
      <FormFieldSettingsRoot
        id={id}
        label={label}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        hintIcon={hintIcon}
        info={info}
        required={required}
        size={size}
        controlSize={controlSize}
        width={rootWidth}
        labelVisibility={labelVisibility}
        chrome={chrome}
        controlBand={controlBand}
        headerHasVisibleContent={headerHasVisibleContent}
        recommendation={resolvedRecommendation}
      >
        {children}
      </FormFieldSettingsRoot>
    )
  }

  return (
    <Field.Root
      id={id}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      hintIcon={hintIcon}
      required={required}
      size={size}
      controlSize={controlSize}
      width={rootWidth}
      labelVisibility={labelVisibility}
      anatomy
    >
      <FieldLayout
        recommendation={recommendation}
        label={labelNode(label, info, required)}
        control={children}
        chrome={chrome}
        size={size}
        controlSize={controlSize}
        controlBand={controlBand}
      />
    </Field.Root>
  )
}
