import { Button, ConfirmDialog } from '@rpg/ui'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { REPEAT_SAVE_ADD_LABEL } from '../mechanics/repeat-save-authoring-copy'
import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  MONSTER_SAVE_REPEAT_PATH,
  readSavingThrowOutcomes,
  repeatSaveRemovalNeedsConfirm,
  saveOutcomesPath,
  saveWatchPath,
  withSavingThrowRepeatSave,
} from '../mechanics/saving-throw-outcomes'

export function RepeatSaveAdd({
  namePrefix,
  visible,
  open,
  onAdd,
}: {
  namePrefix: string
  visible: boolean
  open: boolean
  onAdd: () => void
}) {
  if (!visible || open) return null
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onAdd}
      id={`${namePrefix.replaceAll('.', '-')}-repeat-save`}
    >
      {REPEAT_SAVE_ADD_LABEL}
    </Button>
  )
}

export function RepeatSaveRemove({
  namePrefix,
  outcomesPath: outcomesPathOverride,
  repeatPath: repeatPathOverride,
}: {
  namePrefix: string
  /** Fully qualified outcomes path when already resolved for the row. */
  outcomesPath?: string
  /** Fully qualified repeat path when already resolved for the row. */
  repeatPath?: string
}) {
  const { setValue, unregister } = useFormContext()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const outcomesPath = outcomesPathOverride ?? saveOutcomesPath(namePrefix)
  const repeatPath = repeatPathOverride ?? saveWatchPath(namePrefix, MONSTER_SAVE_REPEAT_PATH)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const repeatSave = outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave
  const clear = () => {
    setValue(
      outcomesPath,
      withSavingThrowRepeatSave(outcomes, undefined),
      CONTENT_FORM_WRITE_OPTIONS,
    )
    unregister(repeatPath, { keepDefaultValue: false })
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          if (repeatSaveRemovalNeedsConfirm(repeatSave)) {
            setConfirmOpen(true)
            return
          }
          clear()
        }}
      >
        Remove
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        headline="Remove repeat save?"
        description="This removes the second failure and any eligibility note."
        confirmLabel="Remove"
        onConfirm={() => {
          setConfirmOpen(false)
          clear()
        }}
      />
    </>
  )
}
