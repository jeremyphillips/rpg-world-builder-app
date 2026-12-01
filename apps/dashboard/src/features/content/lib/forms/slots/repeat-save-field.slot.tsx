import { useWatch } from 'react-hook-form'

import {
  readSavingThrowOutcomes,
  repeatSaveShellIsOpen,
  saveOutcomesPath,
  saveWatchPath,
  shouldShowSaveRepeatSaveAuthoring,
} from '../mechanics/saving-throw-outcomes'
import { RepeatSaveAddControl } from './repeat-save-controls'

export function RepeatSaveField({
  namePrefix,
  outcomesPath: outcomesPathSuffix,
  controlIdPrefix,
}: {
  namePrefix: string
  /** Row-relative outcomes path (`save.outcomes` or omitted for monster `resolution.outcomes`). */
  outcomesPath?: string
  /** Row-relative repeat path when unregistering nested branches. */
  repeatPath?: string
  controlIdPrefix?: string
}) {
  const outcomesPath = outcomesPathSuffix
    ? saveWatchPath(namePrefix, outcomesPathSuffix)
    : saveOutcomesPath(namePrefix)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const repeatSave = outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave
  const visible = shouldShowSaveRepeatSaveAuthoring()
  const open = repeatSaveShellIsOpen(repeatSave)

  if (!visible || open) return null

  const idPrefix = controlIdPrefix ?? (namePrefix.replaceAll('.', '-') || 'repeat-save')

  return (
    <RepeatSaveAddControl
      namePrefix={namePrefix}
      relativeOutcomesPath={outcomesPathSuffix}
      controlIdPrefix={idPrefix}
    />
  )
}
