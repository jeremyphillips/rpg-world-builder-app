'use client'

import * as React from 'react'
import type { Control, FieldValues } from 'react-hook-form'
import { useFormBodyUnsaved } from '../../../form/session/form-session-baseline.client'

import { cn } from '../../../lib/utils'
import { Button } from '../../button/button.client'
import { Field, type FieldSize } from '../anatomy/field.client'
import { FieldLabelContent, FieldLabelLine } from '../anatomy/field-label-content'
import { FieldLayout } from '../anatomy/field-layout'
import type { FieldGroupDialogDisclosure as FieldGroupDialogDisclosureConfig } from './field-group-disclosure.types'
import { FieldGroupSummaryTrigger } from './field-group-summary-trigger.client'
import {
  DEFAULT_SUMMARY_CLOSE_LABEL,
  DEFAULT_SUMMARY_OPEN_LABEL,
  DEFAULT_SUMMARY_UNSAVED_SUFFIX,
  useSummaryDisclosureWatchedValues,
} from './field-group-summary-watch.lib'
import {
  fieldSetResetClasses,
  fieldStackRhythmVariants,
  type FieldRhythm,
} from '../anatomy/field.variants'
import { Modal } from '../../dialog/modal/modal.client'

export type FieldGroupDialogDisclosureProps<TFieldValues extends FieldValues = FieldValues> = {
  legend: string
  panelId: string
  legendId: string
  size?: FieldSize
  rhythm?: FieldRhythm
  className?: string
  disclosure: FieldGroupDialogDisclosureConfig
  control: Control<TFieldValues>
  namePrefix?: string
  children: React.ReactNode
}

/** Faux-input summary that opens the group's editor in a modal — edits apply live; the footer only dismisses. */
export function FieldGroupDialogDisclosure<TFieldValues extends FieldValues = FieldValues>({
  legend,
  panelId,
  legendId,
  size = 'md',
  rhythm = 'compact',
  className,
  disclosure,
  control,
  namePrefix,
  children,
}: FieldGroupDialogDisclosureProps<TFieldValues>) {
  const watchedValues = useSummaryDisclosureWatchedValues(
    control,
    disclosure.summaryDependsOn,
    namePrefix,
  )
  const isDirty = useFormBodyUnsaved({ control })
  const [open, setOpen] = React.useState(false)

  const summary = React.useMemo(
    () => disclosure.resolveSummary(watchedValues),
    [disclosure, watchedValues],
  )

  const openLabel = disclosure.openLabel ?? DEFAULT_SUMMARY_OPEN_LABEL
  const closeLabel = disclosure.closeLabel ?? DEFAULT_SUMMARY_CLOSE_LABEL
  const unsavedSuffix = disclosure.unsavedSuffix ?? DEFAULT_SUMMARY_UNSAVED_SUFFIX
  const showDirtySuffix = Boolean(disclosure.showDirtySuffix && isDirty)
  const disabled = disclosure.disabled ?? false
  const headline = disclosure.dialogHeadline ?? legend

  return (
    <>
      <Field.Root className={className} anatomy>
        <FieldLayout
          wrapControl={false}
          size={size}
          label={
            <FieldLabelLine label={legend} info={disclosure.info}>
              <Field.Label associate={false} id={legendId}>
                <FieldLabelContent label={legend} />
              </Field.Label>
            </FieldLabelLine>
          }
          control={
            <Field.Control>
              <FieldGroupSummaryTrigger
                size={size}
                summary={summary}
                openLabel={openLabel}
                unsavedSuffix={unsavedSuffix}
                showDirtySuffix={showDirtySuffix}
                disabled={disabled}
                labelledBy={legendId}
                expanded={open}
                hasPopup="dialog"
                onOpen={() => setOpen(true)}
              />
            </Field.Control>
          }
        />
      </Field.Root>

      <Modal.Root open={open} onOpenChange={setOpen}>
        <Modal.Content size={disclosure.dialogSize ?? 'md'}>
          <Modal.Header headline={headline} description={disclosure.dialogDescription} />
          <Modal.Body>
            <fieldset className={cn(fieldSetResetClasses, 'min-w-0 border-0 p-0')}>
              <legend className="sr-only">{legend}</legend>
              <div id={panelId} className={fieldStackRhythmVariants({ rhythm })}>
                {children}
              </div>
            </fieldset>
          </Modal.Body>
          <Modal.Footer>
            <Modal.FooterActions>
              <Button variant="primary" type="button" onClick={() => setOpen(false)}>
                {closeLabel}
              </Button>
            </Modal.FooterActions>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </>
  )
}
