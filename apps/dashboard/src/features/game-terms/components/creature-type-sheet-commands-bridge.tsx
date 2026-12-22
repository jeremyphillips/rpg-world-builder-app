import { useLayoutEffect, useRef } from 'react'
import { useFormContext } from 'react-hook-form'

import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary'

import {
  createCreatureTypeSheetFormCommands,
  type CreatureTypeSheetFormCommands,
  type CreatureTypeSheetSeedDefaults,
} from '../lib/vocabulary/creature-type-sheet-form-commands.lib'

export function CreatureTypeSheetCommandsBridge({
  seedDefaults,
  onCommandsChange,
}: {
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  onCommandsChange?: (commands: CreatureTypeSheetFormCommands | undefined) => void
}) {
  const form = useFormContext<CreatureTypeVocabularyEntrySheetFormValues>()
  const seedDefaultsRef = useRef(seedDefaults)
  const onCommandsChangeRef = useRef(onCommandsChange)

  useLayoutEffect(() => {
    seedDefaultsRef.current = seedDefaults
    onCommandsChangeRef.current = onCommandsChange
    const commands = createCreatureTypeSheetFormCommands({
      form,
      getSeedDefaults: () => seedDefaultsRef.current,
    })
    onCommandsChangeRef.current?.(commands)
    return () => {
      onCommandsChangeRef.current?.(undefined)
    }
  }, [form, seedDefaults])

  return null
}
