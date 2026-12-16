'use client'

import * as React from 'react'
import { useMemo } from 'react'

import { isFieldOptionGroup, type FieldOption } from '../../../form/field-config/field-options'
import { ChipsFieldOptions } from '../chips-field/chips-field.client'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import type { ChipSize } from '../../status/chip.lib'
import { cn } from '../../../lib/utils'
import { ChooseCountFieldShell } from '../choose-from-chips-field/choose-count-field-shell.client'
import { FieldAnatomyRowShell } from '../anatomy/field-anatomy-row-shell.client'
import type { FieldSize } from '../anatomy/field.client'
import { fieldHasValidationError } from '../anatomy/field-validation-props'
import { FieldLabelContent } from '../anatomy/field-label-content'
import { useFieldRowParticipation } from '../anatomy/field-row-anatomy.context'
import { fieldPresentationSizeProps } from '../anatomy/field-presentation.lib'
import {
  fieldInlineSentenceClasses,
  fieldInlineSentenceRowClasses,
  fieldLabelVariants,
} from '../anatomy/field.variants'
import { parseChooseCount } from '../choose-from-chips-field/choose-count-field.lib'
import { resolveInlineSentenceOccupantLabel } from './inline-sentence-occupant-label.lib'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'
import type { FieldChrome } from '../anatomy/field-chrome.variants'
import { JoinedPair } from '../joined-pair-field/joined-pair-field.client'
import {
  indexInlineSentenceControls,
  inlineSentenceJoinedPairSegmentKey,
  inlineSentenceSelectTriggerWidthClasses,
  isInlineSentenceBoundSegment,
  isInlineSentenceJoinedPairSegment,
} from './inline-sentence-field.lib'
import type {
  InlineSentenceBelowChips,
  InlineSentenceBoundChips,
  InlineSentenceBoundControl,
  InlineSentenceBoundJoinedPair,
  InlineSentenceBoundNumber,
  InlineSentenceBoundSelect,
  InlineSentenceSegment,
} from './inline-sentence-field.types'
import { InlineSentenceConnector, InlineSentenceRow } from './inline-sentence-row'
import { NumberInput } from '../primitives/number-input/number-input.client'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../primitives/select/select.client'

export type {
  InlineSentenceBelowChips,
  InlineSentenceBoundControl,
  InlineSentenceNumberSegment,
  InlineSentenceSegment,
  InlineSentenceSelectSegment,
  InlineSentenceTextSegment,
} from './inline-sentence-field.types'

export interface InlineSentenceFieldProps {
  id: string
  label: string
  /** Field config name — used to resolve joined-pair segment keys. Defaults to `id`. */
  fieldName?: string
  segments: InlineSentenceSegment[]
  controls: InlineSentenceBoundControl[]
  below?: InlineSentenceBelowChips
  belowControl?: InlineSentenceBoundChips
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  /** Control geometry; defaults to {@link size}. */
  controlSize?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  chipSize?: ChipSize
}

function renderSelectOption(option: FieldOption) {
  return (
    <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
      {option.label}
    </SelectItem>
  )
}

function renderSelectContent(options: InlineSentenceBoundSelect['options']) {
  return (
    <SelectContent>
      {options.map((item) => {
        if (isFieldOptionGroup(item)) {
          return (
            <SelectGroup key={item.label}>
              <SelectLabel>{item.label}</SelectLabel>
              {item.options.map((option) => renderSelectOption(option))}
            </SelectGroup>
          )
        }
        return renderSelectOption(item)
      })}
    </SelectContent>
  )
}

function InlineSentenceNumberControl({
  control,
  label,
  error,
  size,
  disabled,
  ariaLabel,
}: {
  control: InlineSentenceBoundNumber
  label: string
  error?: string
  size: FieldSize
  disabled?: boolean
  ariaLabel?: string
}) {
  const occupantName = resolveInlineSentenceOccupantLabel({
    ariaLabel: ariaLabel ?? `${label} count`,
    segmentName: control.id,
  })

  return (
    <>
      <label htmlFor={control.id} className="sr-only">
        {occupantName}
      </label>
      <NumberInput
        id={control.id}
        size={size}
        digits={control.digits ?? 1}
        stepperMin={control.min}
        stepperMax={control.max}
        min={control.min}
        max={control.max}
        disabled={disabled}
        aria-invalid={fieldHasValidationError(error, control.hasError) ? true : undefined}
        value={control.value ?? ''}
        onChange={(event) => control.onChange?.(parseChooseCount(event.target.value))}
        onBlur={control.onBlur}
      />
    </>
  )
}

function InlineSentenceStackedSegment({
  label,
  labelVisibility = 'srOnly',
  size,
  controlId,
  namingId,
  children,
}: {
  label: string
  labelVisibility?: FieldLabelVisibility
  size: FieldSize
  /** When set, associates a visible/sr-only label with the segment control. */
  controlId?: string
  /** Non-labelable composite group name when the segment does not use `htmlFor`. */
  namingId?: string
  children: React.ReactNode
}) {
  const labelClassName = cn(fieldLabelVariants(), labelVisibility === 'srOnly' && 'sr-only')
  const labelContent = <FieldLabelContent label={label} />

  return (
    <div {...fieldPresentationSizeProps(size)} className={cn('flex w-fit flex-col gap-1.5')}>
      {controlId ? (
        <label htmlFor={controlId} className={labelClassName}>
          {labelContent}
        </label>
      ) : (
        <span id={namingId} className={labelClassName}>
          {labelContent}
        </span>
      )}
      {children}
    </div>
  )
}

function InlineSentenceJoinedPairControl({
  control,
  label,
  labelVisibility = 'srOnly',
  size,
  disabled,
  inAnatomyRow = false,
}: {
  control: InlineSentenceBoundJoinedPair
  label?: string
  labelVisibility?: FieldLabelVisibility
  size: FieldSize
  disabled?: boolean
  inAnatomyRow?: boolean
}) {
  const { start, end } = control
  const startHasError = control.hasError
  const endHasError = control.hasError
  const groupNamingId = React.useId()
  const resolvedLabel = resolveInlineSentenceOccupantLabel({
    label,
    ariaLabel: control.ariaLabel,
    segmentName: 'joinedPair',
  })

  const joinedPair = (
    <JoinedPair.Root
      layout="intrinsic"
      invalid={control.hasError}
      disabled={disabled}
      aria-labelledby={inAnatomyRow ? undefined : groupNamingId}
    >
      {start.kind === 'number' ? (
        <JoinedPair.NumberOccupant
          id={start.id}
          ariaLabel={start.ariaLabel ?? start.name}
          value={start.value}
          size={size}
          disabled={disabled}
          min={start.min}
          max={start.max}
          digits={start.digits}
          hasError={startHasError}
          describedBy={control.describedBy}
          onValueChange={(next) => start.onChange?.(next)}
          onBlur={start.onBlur}
        />
      ) : (
        <JoinedPair.SelectOccupant
          id={start.id}
          ariaLabel={start.ariaLabel ?? start.name}
          value={start.value}
          options={start.options}
          size={size}
          position="start"
          disabled={disabled}
          digits={start.digits}
          sizingLabel={start.sizingLabel}
          sizingLabels={start.sizingLabels}
          placeholder={start.placeholder}
          hasError={startHasError}
          describedBy={control.describedBy}
          allowCustom={start.allowCustom}
          clearable={start.clearable}
          customMin={start.customMin}
          customMax={start.customMax}
          onValueChange={(next) => start.onChange?.(next)}
          onBlur={start.onBlur}
        />
      )}

      <JoinedPair.Divider />

      {end.kind === 'label' ? (
        <JoinedPair.LabelOccupant text={end.text} ariaLabel={end.ariaLabel} size={size} />
      ) : (
        <JoinedPair.SelectOccupant
          id={end.id}
          ariaLabel={end.ariaLabel ?? end.name}
          value={end.value}
          options={end.options}
          size={size}
          position="end"
          disabled={disabled}
          digits={end.digits}
          sizingLabel={end.sizingLabel}
          sizingLabels={end.sizingLabels}
          placeholder={end.placeholder}
          hasError={endHasError}
          describedBy={control.describedBy}
          onValueChange={(next) => end.onChange?.(next)}
          onBlur={end.onBlur}
        />
      )}
    </JoinedPair.Root>
  )

  if (inAnatomyRow) return joinedPair

  return (
    <InlineSentenceStackedSegment
      label={resolvedLabel}
      labelVisibility={labelVisibility}
      size={size}
      namingId={groupNamingId}
    >
      {joinedPair}
    </InlineSentenceStackedSegment>
  )
}

function InlineSentenceSelectControl({
  control,
  label,
  labelVisibility = 'srOnly',
  error,
  size,
  disabled,
  inAnatomyRow = false,
}: {
  control: InlineSentenceBoundSelect
  label?: string
  labelVisibility?: FieldLabelVisibility
  error?: string
  size: FieldSize
  disabled?: boolean
  inAnatomyRow?: boolean
}) {
  const optionNodes = useMemo(() => renderSelectContent(control.options), [control.options])
  const hasOptions = control.options.length > 0
  const triggerWidthClassName =
    control.digits == null && control.sizingLabel == null && control.sizingLabels == null
      ? inlineSentenceSelectTriggerWidthClasses(control.width)
      : undefined
  const occupantName = resolveInlineSentenceOccupantLabel({
    label,
    ariaLabel: control.ariaLabel,
    segmentName: control.id,
  })

  if (!hasOptions) {
    return null
  }

  const selectControl = (
    <Select value={control.value} onValueChange={control.onChange} disabled={disabled}>
      <SelectTrigger
        id={control.id}
        size={size}
        digits={control.digits}
        sizingLabel={control.sizingLabel}
        sizingLabels={control.sizingLabels}
        className={triggerWidthClassName}
        aria-invalid={fieldHasValidationError(error, control.hasError) ? true : undefined}
        onBlur={control.onBlur}
      >
        <SelectValue placeholder={control.placeholder} />
      </SelectTrigger>
      {optionNodes}
    </Select>
  )

  if (!inAnatomyRow && (labelVisibility === 'visible' || label != null)) {
    return (
      <InlineSentenceStackedSegment
        label={occupantName}
        labelVisibility={labelVisibility}
        size={size}
        controlId={control.id}
      >
        {selectControl}
      </InlineSentenceStackedSegment>
    )
  }

  return (
    <>
      <label htmlFor={control.id} className="sr-only">
        {occupantName}
      </label>
      {selectControl}
    </>
  )
}

function renderInlineSentenceBoundControl(options: {
  segment: InlineSentenceSegment
  fieldLabel: string
  error?: string
  size: FieldSize
  disabled?: boolean
  control: InlineSentenceBoundControl
  inAnatomyRow?: boolean
}): React.ReactNode {
  const { segment, fieldLabel, error, size, disabled, control, inAnatomyRow } = options

  if (control.kind === 'number') {
    const numberSegment = segment.kind === 'number' ? segment : undefined
    return (
      <InlineSentenceNumberControl
        control={control}
        label={fieldLabel}
        error={error}
        size={size}
        disabled={disabled}
        ariaLabel={numberSegment?.ariaLabel}
      />
    )
  }

  if (control.kind === 'select') {
    const selectSegment = segment.kind === 'select' ? segment : undefined
    return (
      <InlineSentenceSelectControl
        control={control}
        label={selectSegment?.label}
        labelVisibility={selectSegment?.labelVisibility}
        error={error}
        size={size}
        disabled={disabled}
        inAnatomyRow={inAnatomyRow}
      />
    )
  }

  return null
}

function renderInlineSentenceSegment(options: {
  segment: InlineSentenceSegment
  index: number
  fieldName: string
  fieldLabel: string
  error?: string
  size: FieldSize
  disabled?: boolean
  controlByName: ReturnType<typeof indexInlineSentenceControls>
  inAnatomyRow?: boolean
}): React.ReactNode {
  const {
    segment,
    index,
    fieldName,
    fieldLabel,
    error,
    size,
    disabled,
    controlByName,
    inAnatomyRow,
  } = options

  if (segment.kind === 'text') {
    if (!segment.value) return null
    return (
      <InlineSentenceConnector
        key={`${segment.value}-${index}`}
        size={size}
        tone={segment.tone ?? 'prose'}
      >
        {segment.value}
      </InlineSentenceConnector>
    )
  }

  if (isInlineSentenceJoinedPairSegment(segment)) {
    const segmentKey = inlineSentenceJoinedPairSegmentKey(fieldName, index)
    const joinedControl = controlByName.get(segmentKey)
    if (!joinedControl || joinedControl.kind !== 'joinedPair') return null
    return (
      <InlineSentenceJoinedPairControl
        key={segmentKey}
        control={joinedControl}
        label={segment.label}
        labelVisibility={segment.labelVisibility}
        size={size}
        disabled={disabled}
        inAnatomyRow={inAnatomyRow}
      />
    )
  }

  if (!isInlineSentenceBoundSegment(segment)) return null

  const control = controlByName.get(segment.name)
  if (!control) return null

  const boundControl = renderInlineSentenceBoundControl({
    segment,
    fieldLabel,
    error,
    size,
    disabled,
    control,
    inAnatomyRow,
  })
  if (!boundControl) return null

  return <React.Fragment key={segment.name}>{boundControl}</React.Fragment>
}

function InlineSentenceFieldBody({
  id,
  label,
  fieldName,
  segments,
  error,
  size,
  disabled,
  controlByName,
  inAnatomyRow,
  sentenceClassName,
  below,
  belowControl,
  resolvedChipSize,
  labelledBy,
}: {
  id: string
  label: string
  fieldName: string
  segments: InlineSentenceFieldProps['segments']
  error?: string
  size: FieldSize
  disabled?: boolean
  controlByName: ReturnType<typeof indexInlineSentenceControls>
  inAnatomyRow: boolean
  sentenceClassName: string
  below: InlineSentenceFieldProps['below']
  belowControl: InlineSentenceFieldProps['belowControl']
  resolvedChipSize: ChipSize
  labelledBy?: string
}) {
  return (
    <>
      <InlineSentenceRow className={sentenceClassName}>
        {segments.map((segment, index) =>
          renderInlineSentenceSegment({
            segment,
            index,
            fieldName,
            fieldLabel: label,
            error,
            size,
            disabled,
            controlByName,
            inAnatomyRow,
          }),
        )}
      </InlineSentenceRow>

      {below && belowControl ? (
        <ChipsFieldOptions
          id={belowControl.id}
          options={belowControl.options}
          labelledBy={labelledBy ?? id}
          value={belowControl.value}
          onChange={(next) =>
            belowControl.onChange?.(Array.isArray(next) ? next : next ? [next] : [])
          }
          onBlur={belowControl.onBlur}
          disabled={disabled}
          chipSize={resolvedChipSize}
          multiple={belowControl.multiple}
          max={belowControl.max}
        />
      ) : null}
    </>
  )
}

function InlineSentenceAnatomyField({
  id,
  label,
  error,
  hint,
  hintPosition,
  info,
  required,
  size,
  width,
  chrome,
  labelVisibility,
  body,
}: Pick<
  InlineSentenceFieldProps,
  | 'id'
  | 'label'
  | 'error'
  | 'hint'
  | 'hintPosition'
  | 'info'
  | 'required'
  | 'size'
  | 'width'
  | 'chrome'
  | 'labelVisibility'
> & {
  body: (labelledBy?: string) => React.ReactNode
}) {
  return (
    <FieldAnatomyRowShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      size={size}
      width={width}
      chrome={chrome}
      labelVisibility={labelVisibility}
      controlBand="content-sized"
    >
      {({ labelId }) => body(labelId)}
    </FieldAnatomyRowShell>
  )
}

/** Composable inline prose + bound controls (number, select) with optional chips below. */
export function InlineSentenceField({
  id,
  label,
  fieldName: fieldNameProp,
  segments,
  controls,
  below,
  belowControl,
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
  chipSize,
}: InlineSentenceFieldProps) {
  const controlScale = controlSize ?? size
  const inAnatomyRow = useFieldRowParticipation()
  const fieldName = fieldNameProp ?? id
  const controlByName = useMemo(() => indexInlineSentenceControls(controls), [controls])
  const resolvedChipSize = chipSize ?? below?.chipSize ?? size
  const sentenceClassName = inAnatomyRow
    ? fieldInlineSentenceRowClasses
    : fieldInlineSentenceClasses

  const renderSentenceBody = (labelledBy?: string) => (
    <InlineSentenceFieldBody
      id={id}
      label={label}
      fieldName={fieldName}
      segments={segments}
      error={error}
      size={controlScale}
      disabled={disabled}
      controlByName={controlByName}
      inAnatomyRow={inAnatomyRow}
      sentenceClassName={sentenceClassName}
      below={below}
      belowControl={belowControl}
      resolvedChipSize={resolvedChipSize}
      labelledBy={labelledBy}
    />
  )

  if (inAnatomyRow) {
    return (
      <InlineSentenceAnatomyField
        id={id}
        label={label}
        error={error}
        hint={hint}
        hintPosition={hintPosition}
        info={info}
        required={required}
        size={size}
        width={width}
        chrome={chrome}
        labelVisibility={labelVisibility}
        body={renderSentenceBody}
      />
    )
  }

  return (
    <ChooseCountFieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      disabled={disabled}
      size={size}
      width={width}
      chrome={chrome}
      labelVisibility={labelVisibility}
    >
      {({ legendId }) => renderSentenceBody(legendId)}
    </ChooseCountFieldShell>
  )
}
