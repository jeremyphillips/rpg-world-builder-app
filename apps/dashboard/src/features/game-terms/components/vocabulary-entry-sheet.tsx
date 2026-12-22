import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { DefaultValues } from 'react-hook-form'
import type { FormItem } from '@rpg/ui/form'
import { isApiError } from '@rpg/contracts/shared'
import type {
  ContentUsageBlocker,
  VocabularyOptionSetId,
  VocabularyOptionWithUsage,
} from '@rpg/contracts'

import { ContentFormDrawer } from '@/features/content'
import type { VocabularyEntrySheetSubmitResult } from '@/features/vocabulary'
import {
  CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE,
  type CreatureTypeVocabularyEntrySheetFormValues,
} from '@/features/vocabulary'

import { VocabularyAvailabilityBlockedDialog } from './vocabulary-availability-blocked-dialog'
import { CreatureTypeVocabularyEntrySheetBoundary } from './creature-type-vocabulary-entry-sheet-boundary'
import { useVocabularyEntrySheet } from './use-vocabulary-entry-sheet'
import type {
  CreatureTypeSheetFormCommands,
  CreatureTypeSheetSeedDefaults,
} from '../lib/vocabulary/creature-type-sheet-form-commands.lib'
export type { VocabularyEntryFormValues } from '@/features/vocabulary'

type VocabularyEntrySheetProducerBoundaryProps = {
  enabled: boolean
  baseline: DefaultValues<CreatureTypeVocabularyEntrySheetFormValues>
  fields: FormItem[]
  seedDefaults: CreatureTypeSheetSeedDefaults | undefined
  onCommandsChange?: (commands: CreatureTypeSheetFormCommands | undefined) => void
}

const VocabularyEntrySheetProducerPropsContext =
  createContext<VocabularyEntrySheetProducerBoundaryProps | null>(null)

function VocabularyEntrySheetProducerBoundary({ children }: { children: ReactNode }) {
  const boundary = useContext(VocabularyEntrySheetProducerPropsContext)
  if (!boundary) {
    return <>{children}</>
  }

  return (
    <CreatureTypeVocabularyEntrySheetBoundary
      enabled={boundary.enabled}
      baseline={boundary.baseline}
      fields={boundary.fields}
      seedDefaults={boundary.seedDefaults}
      onCommandsChange={boundary.onCommandsChange}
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

  const producerBoundaryProps = useMemo(
    (): VocabularyEntrySheetProducerBoundaryProps => ({
      enabled: sheet.isCreatureType,
      baseline: sheet.defaultValues,
      fields: sheet.fields,
      seedDefaults: sheet.seedDefaults,
      onCommandsChange: sheet.onSheetCommandsChange,
    }),
    [
      sheet.defaultValues,
      sheet.fields,
      sheet.isCreatureType,
      sheet.onSheetCommandsChange,
      sheet.seedDefaults,
    ],
  )

  return (
    <VocabularyEntrySheetProducerPropsContext.Provider value={producerBoundaryProps}>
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
          producerBoundary: VocabularyEntrySheetProducerBoundary,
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
    </VocabularyEntrySheetProducerPropsContext.Provider>
  )
}
