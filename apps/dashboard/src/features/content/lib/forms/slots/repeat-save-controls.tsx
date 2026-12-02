import { envelopeSaveAuthoringPaths } from '@rpg/contracts'
import { ConfirmDialog, OptionalDisclosureAction } from '@rpg/ui'
import { useFieldControlSize } from '@rpg/ui/form'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  REPEAT_SAVE_ADD_LABEL,
  REPEAT_SAVE_REMOVE_LABEL,
} from '../mechanics/repeat-save-authoring-copy'
import {
  defaultRepeatSaveShell,
  readSavingThrowOutcomes,
  repeatSaveRemovalNeedsConfirm,
  saveOutcomesPath,
  saveWatchPath,
  withSavingThrowRepeatSave,
} from '../mechanics/saving-throw-outcomes'

const DEFAULT_ROW_RELATIVE_REPEAT_PATH = envelopeSaveAuthoringPaths('').repeatPath

export function RepeatSaveAddControl({
  namePrefix,
  relativeOutcomesPath,
  controlIdPrefix,
}: {
  namePrefix?: string
  relativeOutcomesPath?: string
  controlIdPrefix: string
}) {
  const controlSize = useFieldControlSize()
  const { getValues, setValue } = useFormContext()
  const outcomesPath = relativeOutcomesPath
    ? saveWatchPath(namePrefix ?? '', relativeOutcomesPath)
    : saveOutcomesPath(namePrefix ?? '')

  return (
    <OptionalDisclosureAction
      action="add"
      placement="standalone"
      fieldSize={controlSize}
      className="w-fit justify-start"
      aria-label={REPEAT_SAVE_ADD_LABEL}
      aria-controls={`${controlIdPrefix}-repeat-save-section`}
      aria-expanded={false}
      onClick={() => {
        const current = readSavingThrowOutcomes(getValues(outcomesPath))
        if (current.find((outcome) => outcome.result === 'failed-save')?.repeatSave) return
        setValue(
          outcomesPath,
          withSavingThrowRepeatSave(current, defaultRepeatSaveShell()),
          CONTENT_FORM_WRITE_OPTIONS,
        )
      }}
    >
      {REPEAT_SAVE_ADD_LABEL}
    </OptionalDisclosureAction>
  )
}

export function RepeatSaveRemoveControl({
  namePrefix,
  relativeOutcomesPath,
  relativeRepeatPath,
  controlIdPrefix,
  outcomesPath: outcomesPathOverride,
  repeatPath: repeatPathOverride,
}: {
  namePrefix?: string
  relativeOutcomesPath?: string
  relativeRepeatPath?: string
  controlIdPrefix?: string
  /** Fully qualified outcomes path when already resolved for the row. */
  outcomesPath?: string
  /** Fully qualified repeat path when already resolved for the row. */
  repeatPath?: string
}) {
  const controlSize = useFieldControlSize()
  const { getValues, setValue, unregister } = useFormContext()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const outcomesPath =
    outcomesPathOverride ??
    (relativeOutcomesPath
      ? saveWatchPath(namePrefix ?? '', relativeOutcomesPath)
      : saveOutcomesPath(namePrefix ?? ''))
  const repeatPath =
    repeatPathOverride ??
    saveWatchPath(namePrefix ?? '', relativeRepeatPath ?? DEFAULT_ROW_RELATIVE_REPEAT_PATH)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const repeatSave = outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave

  const clear = () => {
    const current = readSavingThrowOutcomes(getValues(outcomesPath))
    setValue(
      outcomesPath,
      withSavingThrowRepeatSave(current, undefined),
      CONTENT_FORM_WRITE_OPTIONS,
    )
    unregister(repeatPath, { keepDefaultValue: false })
    unregister(`${repeatPath}.secondFailure.effects`, { keepDefaultValue: false })
  }

  return (
    <>
      <OptionalDisclosureAction
        action="clear"
        placement="inlineWithLabel"
        fieldSize={controlSize}
        aria-label={REPEAT_SAVE_REMOVE_LABEL}
        aria-controls={controlIdPrefix ? `${controlIdPrefix}-repeat-save-section` : undefined}
        onClick={() => {
          if (repeatSaveRemovalNeedsConfirm(repeatSave)) {
            setConfirmOpen(true)
            return
          }
          clear()
        }}
      >
        {REPEAT_SAVE_REMOVE_LABEL}
      </OptionalDisclosureAction>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        headline="Remove repeat save?"
        description="This removes repeat save timing, eligibility, and second failure effects."
        confirmLabel="Remove"
        onConfirm={() => {
          setConfirmOpen(false)
          clear()
        }}
      />
    </>
  )
}
