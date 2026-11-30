import { ConfirmDialog, OptionalDisclosureAction } from '@rpg/ui'
import { useFieldControlSize } from '@rpg/ui/form'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  SHARED_OUTCOME_ADD_LABEL,
  SHARED_OUTCOME_REMOVE_LABEL,
} from '../mechanics/failed-or-success-save-authoring-copy'
import {
  appendSavingThrowSharedOutcomeRow,
  failureOrSuccessRemovalNeedsConfirm,
  readSavingThrowOutcomes,
  saveWatchPath,
  withSavingThrowFailureOrSuccessOutcome,
} from '../mechanics/saving-throw-outcomes'

export function SharedOutcomeAddControl({
  namePrefix,
  relativeOutcomesPath,
  controlIdPrefix,
}: {
  namePrefix?: string
  relativeOutcomesPath: string
  controlIdPrefix: string
}) {
  const controlSize = useFieldControlSize()
  const { getValues, setValue } = useFormContext()
  const outcomesPath = saveWatchPath(namePrefix ?? '', relativeOutcomesPath)

  return (
    <OptionalDisclosureAction
      action="add"
      placement="standalone"
      fieldSize={controlSize}
      className="w-fit justify-start"
      aria-label={SHARED_OUTCOME_ADD_LABEL}
      aria-controls={`${controlIdPrefix}-shared-outcome-section`}
      aria-expanded={false}
      onClick={() => {
        const current = readSavingThrowOutcomes(getValues(outcomesPath))
        setValue(
          outcomesPath,
          appendSavingThrowSharedOutcomeRow(current),
          CONTENT_FORM_WRITE_OPTIONS,
        )
      }}
    >
      {SHARED_OUTCOME_ADD_LABEL}
    </OptionalDisclosureAction>
  )
}

export function SharedOutcomeRemoveControl({
  outcomesPath,
  controlIdPrefix,
}: {
  outcomesPath: string
  controlIdPrefix: string
}) {
  const controlSize = useFieldControlSize()
  const { setValue } = useFormContext()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))

  const clear = () => {
    setValue(
      outcomesPath,
      withSavingThrowFailureOrSuccessOutcome(outcomes, ''),
      CONTENT_FORM_WRITE_OPTIONS,
    )
  }

  return (
    <>
      <OptionalDisclosureAction
        action="clear"
        placement="inlineWithLabel"
        fieldSize={controlSize}
        aria-label={SHARED_OUTCOME_REMOVE_LABEL}
        aria-controls={`${controlIdPrefix}-shared-outcome-section`}
        onClick={() => {
          if (failureOrSuccessRemovalNeedsConfirm(outcomes)) {
            setConfirmOpen(true)
            return
          }
          clear()
        }}
      >
        {SHARED_OUTCOME_REMOVE_LABEL}
      </OptionalDisclosureAction>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        headline="Remove shared outcome?"
        description="This removes the rules text for the failure or success note."
        confirmLabel="Remove"
        onConfirm={() => {
          setConfirmOpen(false)
          clear()
        }}
      />
    </>
  )
}
