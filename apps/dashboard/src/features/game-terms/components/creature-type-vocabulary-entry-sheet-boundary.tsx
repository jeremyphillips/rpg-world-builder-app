import type { ReactNode } from 'react'
import type { DefaultValues } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'
import { FormSessionBaselineProvider, useSchemaFormBaseline } from '@rpg/ui/form'
import type { FormItem } from '@rpg/ui/form'

import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import { CreatureTypeSheetCommandsBridge } from './creature-type-sheet-commands-bridge'
import type { MutableRefObject } from 'react'

import type {
  CreatureTypeSheetFormCommands,
  CreatureTypeSheetSeedDefaults,
} from '../lib/vocabulary/creature-type-sheet-form-commands.lib'

function CreatureTypeVocabularyEntrySheetBoundaryInner({
  baseline,
  fields,
  seedDefaults,
  commandsRef,
  onCommandsGenerationChange,
  children,
}: {
  baseline: DefaultValues<CreatureTypeVocabularyEntrySheetFormValues>
  fields: FormItem[]
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  commandsRef: MutableRefObject<CreatureTypeSheetFormCommands | undefined>
  onCommandsGenerationChange?: () => void
  children: ReactNode
}) {
  const form = useFormContext<CreatureTypeVocabularyEntrySheetFormValues>()
  const session = useSchemaFormBaseline<CreatureTypeVocabularyEntrySheetFormValues>(
    form,
    baseline,
    fields,
  )

  return (
    <FormSessionBaselineProvider value={session}>
      <CreatureTypeSheetCommandsBridge
        seedDefaults={seedDefaults}
        commandsRef={commandsRef}
        onCommandsGenerationChange={onCommandsGenerationChange}
      />
      {children}
    </FormSessionBaselineProvider>
  )
}

export function CreatureTypeVocabularyEntrySheetBoundary({
  enabled,
  baseline,
  fields,
  seedDefaults,
  commandsRef,
  onCommandsGenerationChange,
  children,
}: {
  enabled: boolean
  baseline: DefaultValues<CreatureTypeVocabularyEntrySheetFormValues>
  fields: FormItem[]
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  commandsRef: MutableRefObject<CreatureTypeSheetFormCommands | undefined>
  onCommandsGenerationChange?: () => void
  children: ReactNode
}) {
  if (!enabled) return <>{children}</>

  return (
    <CreatureTypeVocabularyEntrySheetBoundaryInner
      baseline={baseline}
      fields={fields}
      seedDefaults={seedDefaults}
      commandsRef={commandsRef}
      onCommandsGenerationChange={onCommandsGenerationChange}
    >
      {children}
    </CreatureTypeVocabularyEntrySheetBoundaryInner>
  )
}
