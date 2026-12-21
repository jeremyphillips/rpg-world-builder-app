import { useLayoutEffect, useRef, type MutableRefObject } from 'react'
import { useFormContext } from 'react-hook-form'

import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import {
  createCreatureTypeSheetFormCommands,
  type CreatureTypeSheetFormCommands,
  type CreatureTypeSheetSeedDefaults,
} from '../lib/vocabulary/creature-type-sheet-form-commands.lib'

export function CreatureTypeSheetCommandsBridge({
  seedDefaults,
  commandsRef,
  onCommandsGenerationChange,
}: {
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  commandsRef: MutableRefObject<CreatureTypeSheetFormCommands | undefined>
  onCommandsGenerationChange?: () => void
}) {
  const form = useFormContext<CreatureTypeVocabularyEntrySheetFormValues>()
  const seedDefaultsRef = useRef(seedDefaults)
  seedDefaultsRef.current = seedDefaults
  const onGenerationChangeRef = useRef(onCommandsGenerationChange)
  onGenerationChangeRef.current = onCommandsGenerationChange

  useLayoutEffect(() => {
    commandsRef.current = createCreatureTypeSheetFormCommands({
      form,
      getSeedDefaults: () => seedDefaultsRef.current,
    })
    onGenerationChangeRef.current?.()
    return () => {
      commandsRef.current = undefined
      onGenerationChangeRef.current?.()
    }
  }, [commandsRef, form])

  return null
}
