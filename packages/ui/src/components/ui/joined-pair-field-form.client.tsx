'use client'

import type { ReactNode } from 'react'

import { Field, type FieldSize } from './field.client'
import {
  pickFieldChromeProps,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from './field-chrome.variants'
import type { FieldWidth } from './field-control.variants'
import type { FieldHintPosition } from './field.variants'
import { FieldLayout } from './field-layout'
import {
  JoinedPairControlAdapter,
  type JoinedPairControlAdapterEndSelect,
  type JoinedPairControlAdapterStartNumber,
  type JoinedPairControlAdapterStartSelect,
} from '../../form/renderers/control-adapters/joined-pair-control-adapter.client'
import type {
  JoinedPairEndOccupantConfig,
  JoinedPairStartOccupantConfig,
} from './joined-pair-field.types'
import { FormFieldLabel } from '../../form/presentation/form-field-label.client'
import type { FieldLabelVisibility } from '../../form/form-heading.lib'
import { OptionalFieldDisclosure } from './optional-field-disclosure.client'
import type { FormFieldLeafPresenceParticipation } from '../../form/renderers/presence/form-field-leaf-presence.types'

export type JoinedPairFieldFormStartSelectControl = JoinedPairControlAdapterStartSelect
export type JoinedPairFieldFormStartNumberControl = JoinedPairControlAdapterStartNumber
export type JoinedPairFieldFormEndSelectControl = JoinedPairControlAdapterEndSelect

export interface JoinedPairFieldFormProps {
  id: string
  label: string
  labelVisibility?: FieldLabelVisibility
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  start: JoinedPairFieldFormStartSelectControl | JoinedPairFieldFormStartNumberControl
  end:
    | JoinedPairFieldFormEndSelectControl
    | {
        kind: 'label'
        text: string
        ariaLabel: string
      }
  startOccupant: JoinedPairStartOccupantConfig
  endOccupant: JoinedPairEndOccupantConfig
  showLayoutMessage?: boolean
  leafPresence?: FormFieldLeafPresenceParticipation
}

/** Standalone joined-pair field shell — label, occupants, and shared error slot. */
export function JoinedPairFieldForm({
  id,
  label,
  labelVisibility = 'visible',
  error,
  hint,
  hintPosition,
  info,
  required,
  disabled,
  size = 'md',
  width = 'full',
  chrome,
  start,
  end,
  startOccupant,
  endOccupant,
  showLayoutMessage = true,
  leafPresence,
}: JoinedPairFieldFormProps) {
  const labelId = `${id}-label`
  const hasError = Boolean(error)

  const adapter = (
    <JoinedPairControlAdapter
      labelId={labelId}
      controlSize={size}
      disabled={disabled}
      required={required}
      invalid={hasError}
      start={start}
      end={end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
    />
  )

  if (leafPresence) {
    const { presence, disclosure, disclosureActions, feedback } = leafPresence
    const control = leafPresence.control ?? adapter
    const open = presence.open
    return (
      <>
        <Field.Root
          id={id}
          error={open ? (feedback.controlError ? undefined : error) : error}
          invalid={leafPresence.feedback.controlInvalid || hasError}
          describedBy={open ? (feedback.controlDescribedBy ?? undefined) : undefined}
          hint={open ? feedback.controlHint : hint}
          hintPosition={open && feedback.controlHint ? 'below-label' : hintPosition}
          required={required}
          width={resolveFieldAnatomyWidth(width, chrome)}
          size={size}
          labelVisibility={labelVisibility}
          {...pickFieldChromeProps({ chrome })}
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
            labeled={disclosure.labeled}
            summary={presence.summary ?? presence.collapsedSummary}
            sourcePreview={presence.sourcePreview}
            addDisabled={presence.addDisabled}
            hint={
              open ? (feedback.disclosureHint ?? feedback.controlHint) : feedback.disclosureHint
            }
            error={feedback.disclosureError}
            {...disclosureActions}
          >
            {open ? control : null}
          </OptionalFieldDisclosure>
        </Field.Root>
        {presence.confirmDialog}
      </>
    )
  }

  return (
    <Field.Root
      id={id}
      error={error}
      hint={hint}
      hintPosition={hintPosition}
      required={required}
      width={resolveFieldAnatomyWidth(width, chrome)}
      size={size}
      labelVisibility={labelVisibility}
      {...pickFieldChromeProps({ chrome })}
      anatomy
    >
      <FieldLayout
        wrapControl={false}
        chrome={chrome}
        size={size}
        showMessageRegion={showLayoutMessage}
        label={<FormFieldLabel id={labelId} label={label} required={required} info={info} />}
        control={adapter}
      />
    </Field.Root>
  )
}
