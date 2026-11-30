import { useFormContext, useWatch } from 'react-hook-form'

import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  MONSTER_SAVE_REPEAT_PATH,
  defaultRepeatSaveShell,
  readSavingThrowOutcomes,
  repeatSaveShellIsOpen,
  saveOutcomesPath,
  saveWatchPath,
  shouldShowSaveRepeatSaveAuthoring,
  withSavingThrowRepeatSave,
} from '../mechanics/saving-throw-outcomes'
import { RepeatSaveAdd, RepeatSaveRemove } from './repeat-save-controls'

export function RepeatSaveField({
  namePrefix,
  outcomesPath: outcomesPathSuffix,
  repeatPath: repeatPathSuffix,
}: {
  namePrefix: string
  /** Row-relative outcomes path (`save.outcomes` or omitted for monster `resolution.outcomes`). */
  outcomesPath?: string
  /** Row-relative repeat path when unregistering nested branches. */
  repeatPath?: string
}) {
  const { setValue } = useFormContext()
  const outcomesPath = outcomesPathSuffix
    ? saveWatchPath(namePrefix, outcomesPathSuffix)
    : saveOutcomesPath(namePrefix)
  const repeatPath = saveWatchPath(namePrefix, repeatPathSuffix ?? MONSTER_SAVE_REPEAT_PATH)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const repeatSave = outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave
  const visible = shouldShowSaveRepeatSaveAuthoring()
  const open = repeatSaveShellIsOpen(repeatSave)

  return (
    <>
      <RepeatSaveAdd
        namePrefix={namePrefix}
        visible={visible}
        open={open}
        onAdd={() => {
          if (open) return
          setValue(
            outcomesPath,
            withSavingThrowRepeatSave(outcomes, defaultRepeatSaveShell()),
            CONTENT_FORM_WRITE_OPTIONS,
          )
        }}
      />
      {open ? (
        <RepeatSaveRemove
          namePrefix={namePrefix}
          outcomesPath={outcomesPath}
          repeatPath={repeatPath}
        />
      ) : null}
    </>
  )
}
