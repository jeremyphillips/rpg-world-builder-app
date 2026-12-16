'use client'

import type { ReactNode } from 'react'

import { cn } from '../../../lib/utils'
import type { FieldControlBand } from '../anatomy/field-control-band.variants'
import { FieldControlRegionParticipationMount } from '../anatomy/field-control-region-participation.client'
import { FieldChromeShell } from '../anatomy/field-chrome-shell'
import { resolveFieldPresentation } from '../groups/field-row-presentation.lib'
import { hasActiveFieldChrome, type FieldChrome } from '../anatomy/field-chrome.variants'
import {
  FieldErrorText,
  FieldHintBelowLabel,
  FieldHintText,
  type FieldSize,
} from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { fieldWidthVariants } from '../anatomy/field-control.variants'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { showOwnedLabelSlot } from '../anatomy/owned-label-visibility.lib'
import { FieldLabelContent, FieldLabelLine } from '../anatomy/field-label-content'
import { resolveOwnedLabelPolicy } from '../anatomy/field-required.lib'
import { fieldPresentationSizeProps } from '../anatomy/field-presentation.lib'
import {
  fieldAnatomyStackVariants,
  fieldInlineControlRowClasses,
  fieldLabelHintStackClasses,
  fieldLabelVariants,
  type FieldHintPosition,
} from '../anatomy/field.variants'

export interface DiceFormulaInlineFieldProps {
  id: string
  label: string
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  size?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  inlineLabelId: string
  hintId: string
  errorId: string
  describedBy?: string
  hasError: boolean
  controls: ReactNode
  controlBand?: FieldControlBand
  onBlur?: () => void
}

function DiceFormulaInlineLabel({
  label,
  labelVisibility,
  required,
  info,
  size,
  inlineLabelId,
}: Pick<
  DiceFormulaInlineFieldProps,
  'label' | 'labelVisibility' | 'required' | 'info' | 'size' | 'inlineLabelId'
>) {
  const { showRequiredMarker, nameClassName } = resolveOwnedLabelPolicy(
    required,
    labelVisibility ?? 'visible',
  )
  return (
    <FieldLabelLine label={label} info={info}>
      <span
        id={inlineLabelId}
        {...fieldPresentationSizeProps(size ?? 'md')}
        className={cn(fieldLabelVariants({ copy: true }), nameClassName ?? 'shrink-0')}
      >
        <FieldLabelContent label={label} showRequiredMarker={showRequiredMarker} />
      </span>
    </FieldLabelLine>
  )
}

function DiceFormulaInlineBody({
  label,
  labelVisibility,
  hint,
  hintPosition,
  info,
  required,
  size,
  inlineLabelId,
  hintId,
  error,
  controls,
  controlBand = 'content-sized',
}: Pick<
  DiceFormulaInlineFieldProps,
  | 'label'
  | 'labelVisibility'
  | 'hint'
  | 'hintPosition'
  | 'info'
  | 'required'
  | 'size'
  | 'inlineLabelId'
  | 'hintId'
  | 'error'
  | 'controls'
  | 'controlBand'
>) {
  const presentation = resolveFieldPresentation({
    size: size ?? 'md',
    labelLayout: 'hidden',
    controlBand,
  })
  const hintInLabelSlot = hintPosition === 'below-label' && Boolean(hint)
  const showLabelSlot = showOwnedLabelSlot({
    labelVisibility,
    hintInLabelSlot,
    hasInfo: info != null,
  })
  const ownedLabel = (
    <DiceFormulaInlineLabel
      label={label}
      labelVisibility={labelVisibility}
      required={required}
      info={info}
      size={size}
      inlineLabelId={inlineLabelId}
    />
  )

  return (
    <>
      {showLabelSlot ? (
        <div className={fieldInlineControlRowClasses}>
          {hintInLabelSlot ? (
            <div className={fieldLabelHintStackClasses}>
              {ownedLabel}
              <FieldHintBelowLabel hint={hint} hintId={hintId} size={size} />
            </div>
          ) : (
            ownedLabel
          )}
          <FieldControlRegionParticipationMount
            surface="band"
            controlBand={controlBand}
            control={controls}
            wrapControl={false}
            controlBandClassName={presentation.controlBandClassName}
          />
        </div>
      ) : (
        <>
          {ownedLabel}
          <div className={fieldInlineControlRowClasses}>
            <FieldControlRegionParticipationMount
              surface="band"
              controlBand={controlBand}
              control={controls}
              wrapControl={false}
              controlBandClassName={presentation.controlBandClassName}
            />
          </div>
        </>
      )}
      {hintPosition === 'below-control' && hint && !error ? (
        <FieldHintText id={hintId} size={size}>
          {hint}
        </FieldHintText>
      ) : null}
    </>
  )
}

/** Inline label + dice controls row for {@link DiceFormulaField}. */
export function DiceFormulaInlineField({
  id,
  label,
  error,
  hint,
  hintPosition = 'below-label',
  info,
  required = false,
  size = 'md',
  width = 'full',
  chrome,
  labelVisibility = 'visible',
  inlineLabelId,
  hintId,
  errorId,
  describedBy,
  hasError,
  controls,
  controlBand = 'content-sized',
  onBlur,
}: DiceFormulaInlineFieldProps) {
  const inlineBody = (
    <DiceFormulaInlineBody
      label={label}
      labelVisibility={labelVisibility}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      size={size}
      inlineLabelId={inlineLabelId}
      hintId={hintId}
      error={error}
      controls={controls}
      controlBand={controlBand}
    />
  )

  return (
    <div
      id={id}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
      {...fieldPresentationSizeProps(size)}
      className={cn(fieldAnatomyStackVariants({ size }), fieldWidthVariants({ width }))}
      onBlur={onBlur}
    >
      {hasActiveFieldChrome(chrome) ? (
        <FieldChromeShell chrome={chrome} size={size}>
          {inlineBody}
        </FieldChromeShell>
      ) : (
        inlineBody
      )}
      {error ? (
        <FieldErrorText id={errorId} size={size}>
          {error}
        </FieldErrorText>
      ) : null}
    </div>
  )
}
