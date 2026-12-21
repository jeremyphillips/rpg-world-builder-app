import { useCallback, useRef, useState, type ReactNode } from 'react'
import type { DefaultValues } from 'react-hook-form'
import type { FormItem } from '@rpg/ui/form'
import { isApiError } from '@rpg/contracts/shared'
import type {
  ContentUsageBlocker,
  VocabularyOptionSetId,
  VocabularyOptionWithUsage,
} from '@rpg/contracts'

import { ContentFormDrawer } from '@/features/content'
import type {
  VocabularyEntryFormValues,
  VocabularyEntrySheetSubmitResult,
} from '@/features/vocabulary'
import { CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import { VocabularyAvailabilityBlockedDialog } from './vocabulary-availability-blocked-dialog'
import { CreatureTypeVocabularyEntrySheetBoundary } from './creature-type-vocabulary-entry-sheet-boundary'
import { useVocabularyEntrySheet } from './use-vocabulary-entry-sheet'
import type {
  CreatureTypeSheetFormCommands,
  CreatureTypeSheetSeedDefaults,
} from '../lib/vocabulary/creature-type-sheet-form-commands.lib'
import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

export type { VocabularyEntryFormValues } from '@/features/vocabulary'

type VocabularyEntrySheetProducerBoundaryProps = {
  enabled: boolean
  baseline: DefaultValues<CreatureTypeVocabularyEntrySheetFormValues>
  fields: FormItem[]
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  commandsRef: React.MutableRefObject<CreatureTypeSheetFormCommands | undefined>
  onCommandsGenerationChange?: () => void
}

function VocabularyEntrySheetProducerBoundary({
  children,
  boundaryPropsRef,
}: {
  children: ReactNode
  boundaryPropsRef: React.RefObject<VocabularyEntrySheetProducerBoundaryProps>
}) {
  const boundary = boundaryPropsRef.current
  return (
    <CreatureTypeVocabularyEntrySheetBoundary
      enabled={boundary.enabled}
      baseline={boundary.baseline}
      fields={boundary.fields}
      seedDefaults={boundary.seedDefaults}
      commandsRef={boundary.commandsRef}
      onCommandsGenerationChange={boundary.onCommandsGenerationChange}
    >
      {children}
    </CreatureTypeVocabularyEntrySheetBoundary>
  )
}

type VocabularyEntrySheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  campaignId: string
  setId: VocabularyOptionSetId
  createHeadline: string
  entry?: VocabularyOptionWithUsage
  isPending: boolean
  onResult: (result: VocabularyEntrySheetSubmitResult) => void | Promise<void>
}

/** Add/edit vocabulary entry form in a side sheet. */
export function VocabularyEntrySheet(props: VocabularyEntrySheetProps) {
  const [blockedOpen, setBlockedOpen] = useState(false)
  const [blockers, setBlockers] = useState<ContentUsageBlocker[]>([])
  const [saveConflict, setSaveConflict] = useState(false)

  const handleBlocked = useCallback((nextBlockers: ContentUsageBlocker[]) => {
    setBlockers(nextBlockers)
    setBlockedOpen(true)
  }, [])

  const handleResult = useCallback(
    async (result: VocabularyEntrySheetSubmitResult) => {
      try {
        await props.onResult(result)
        setSaveConflict(false)
      } catch (error) {
        if (isApiError(error) && error.status === 409 && error.code === 'conflict') {
          setSaveConflict(true)
          throw error
        }
        throw error
      }
    },
    [props],
  )

  const sheet = useVocabularyEntrySheet({
    ...props,
    onResult: handleResult,
    onBlocked: handleBlocked,
  })

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setSaveConflict(false)
      }
      props.onOpenChange(nextOpen)
    },
    [props],
  )

  const boundaryPropsRef = useRef<VocabularyEntrySheetProducerBoundaryProps>({
    enabled: false,
    baseline: {},
    fields: [],
    seedDefaults: undefined,
    commandsRef: { current: undefined },
    onCommandsGenerationChange: undefined,
  })
  boundaryPropsRef.current = {
    enabled: sheet.isCreatureType,
    baseline: sheet.defaultValues,
    fields: sheet.fields,
    seedDefaults: sheet.seedDefaults,
    commandsRef: sheet.sheetCommandsRef,
    onCommandsGenerationChange: sheet.bumpCommandsGeneration,
  }

  const producerBoundary = useCallback(
    ({ children }: { children: ReactNode }) => (
      <VocabularyEntrySheetProducerBoundary boundaryPropsRef={boundaryPropsRef}>
        {children}
      </VocabularyEntrySheetProducerBoundary>
    ),
    [],
  )

  return (
    <>
      <ContentFormDrawer
        open={props.open}
        onOpenChange={handleOpenChange}
        title={sheet.headline}
        description={
          sheet.isEdit
            ? undefined
            : sheet.isCreatureType
              ? 'Custom entries appear as Custom in this campaign.'
              : 'Custom entries appear as Custom in this campaign.'
        }
        pending={props.isPending}
        mode={props.mode}
        submitDisabled={saveConflict}
        submitLabel={sheet.isEdit ? 'Save' : 'Create'}
        formError={saveConflict ? CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE : null}
        form={{
          schema: sheet.schema,
          fields: sheet.fields,
          defaultValues: sheet.defaultValues,
          formKey: sheet.formKey,
          producerBoundary,
        }}
        onSubmit={(values, form) => sheet.handleSubmit(values, form)}
      />

      <VocabularyAvailabilityBlockedDialog
        open={blockedOpen}
        onOpenChange={setBlockedOpen}
        campaignId={props.campaignId}
        targetName={props.mode === 'edit' && props.entry ? props.entry.label : undefined}
        blockers={blockers}
      />
    </>
  )
}
