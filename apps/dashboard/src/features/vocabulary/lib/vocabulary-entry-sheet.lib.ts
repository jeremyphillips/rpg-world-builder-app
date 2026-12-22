import {
  CREATURE_TYPE_SET_ID,
  type ContentUsageBlocker,
  type UpdateVocabularyEntryInput,
  type VocabularyOptionSetId,
  type VocabularyOptionWithUsage,
} from '@rpg/contracts'
import { getVocabularySetCapability } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import { getFormSessionBaseline } from '@rpg/ui/form'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

import { fetchVocabularyDisableAvailability } from '../api/vocabulary-api'
import {
  vocabularyAvailableFromStatus,
  vocabularyStatusFromAvailable,
  type VocabularyEntryFormValues,
  type VocabularyEntrySheetFormValues,
} from './vocabulary-entry-form-fields'
import { getVocabularyEntryFormDefinition } from './vocabulary-entry-form-registry'
import {
  buildCreatureTypeVocabularyCreatePayload,
  buildCreatureTypeVocabularyEditPatch,
  type CreatureTypeVocabularyEntrySheetFormValues,
} from './creature-type-vocabulary-entry-form.lib'
import {
  CREATURE_TYPE_SHEET_CHANGED_FIELD_LOAD_BLOCKED_MESSAGE,
  creatureTypeChangedFieldLoadBlocked,
  type CreatureTypeSheetQueryReadiness,
} from './creature-type-vocabulary-entry-sheet-copy.lib'

export function requireVocabularyEntryFormDefinition(setId: VocabularyOptionSetId): void {
  const capability = getVocabularySetCapability(setId)
  if (!capability.create && !capability.edit) {
    return
  }

  if (!getVocabularyEntryFormDefinition(setId)) {
    throw new Error(`Missing vocabulary form definition for "${setId}".`)
  }
}

function vocabularyEntryFormValuesFromSheet(
  setId: VocabularyOptionSetId,
  values: VocabularyEntrySheetFormValues,
  status: VocabularyEntryFormValues['status'],
): VocabularyEntryFormValues {
  return {
    label: values.label,
    description: values.description ?? '',
    status,
    ...(setId === CREATURE_TYPE_SET_ID
      ? { languageAffinities: values.languageAffinities ?? [] }
      : {}),
  }
}

async function assertVocabularyDisableAllowedForSheetEdit(input: {
  campaignId: string
  setId: VocabularyOptionSetId
  entry: VocabularyOptionWithUsage
  nextStatus: VocabularyEntryFormValues['status']
  onBlocked: (blockers: ContentUsageBlocker[]) => void
}): Promise<boolean> {
  const wasActive = input.entry.status === 'active'
  if (!wasActive || input.nextStatus !== 'disabled') {
    return true
  }

  const availability = await fetchVocabularyDisableAvailability(
    input.campaignId,
    input.setId,
    input.entry.id,
  )
  if (availability.status === 'blocked') {
    input.onBlocked(availability.blockers)
    return false
  }

  return true
}

export function buildVocabularyEntrySheetDefaultValues(
  isEdit: boolean,
  entry?: VocabularyOptionWithUsage,
): VocabularyEntrySheetFormValues {
  if (isEdit && entry) {
    return {
      label: entry.label,
      description: entry.description ?? '',
      available: vocabularyAvailableFromStatus(entry.status),
      languageAffinities: entry.languageAffinities ?? [],
    }
  }

  return {
    label: '',
    description: '',
    available: true,
    languageAffinities: [],
  }
}

export type VocabularyEntrySheetSubmitResult =
  | { kind: 'create'; values: VocabularyEntryFormValues }
  | { kind: 'patch'; patch: UpdateVocabularyEntryInput }
  | { kind: 'noop' }

async function submitCreatureTypeVocabularyEntrySheet(input: {
  values: CreatureTypeVocabularyEntrySheetFormValues
  isEdit: boolean
  entry?: VocabularyOptionWithUsage
  campaignId: string
  fields: FormItem[]
  form?: UseFormReturn<FieldValues>
  creatureTypeQueryReadiness?: CreatureTypeSheetQueryReadiness
  onResult: (result: VocabularyEntrySheetSubmitResult) => void | Promise<void>
  onBlocked: (blockers: ContentUsageBlocker[]) => void
}): Promise<void> {
  const nextStatus = vocabularyStatusFromAvailable(input.values.available)

  if (input.isEdit && input.entry) {
    const allowed = await assertVocabularyDisableAllowedForSheetEdit({
      campaignId: input.campaignId,
      setId: CREATURE_TYPE_SET_ID,
      entry: input.entry,
      nextStatus,
      onBlocked: input.onBlocked,
    })
    if (!allowed) {
      return
    }

    const baseline =
      (getFormSessionBaseline(input.form?.control)?.baseline as
        | CreatureTypeVocabularyEntrySheetFormValues
        | undefined) ?? input.values

    if (
      input.creatureTypeQueryReadiness &&
      creatureTypeChangedFieldLoadBlocked({
        baseline,
        values: input.values,
        readiness: input.creatureTypeQueryReadiness,
      })
    ) {
      input.form?.setError('root', {
        type: 'manual',
        message: CREATURE_TYPE_SHEET_CHANGED_FIELD_LOAD_BLOCKED_MESSAGE,
      })
      return
    }

    const patch = buildCreatureTypeVocabularyEditPatch({
      baseline,
      values: input.values,
      items: input.fields,
    })
    if (!patch) {
      await input.onResult({ kind: 'noop' })
      return
    }

    await input.onResult({ kind: 'patch', patch })
    return
  }

  await input.onResult({
    kind: 'create',
    values: buildCreatureTypeVocabularyCreatePayload(input.values),
  })
}

export async function submitVocabularyEntrySheet(input: {
  values: VocabularyEntrySheetFormValues | CreatureTypeVocabularyEntrySheetFormValues
  isEdit: boolean
  entry?: VocabularyOptionWithUsage
  campaignId: string
  setId: VocabularyOptionSetId
  fields?: FormItem[]
  form?: UseFormReturn<FieldValues>
  creatureTypeQueryReadiness?: CreatureTypeSheetQueryReadiness
  onResult: (result: VocabularyEntrySheetSubmitResult) => void | Promise<void>
  onBlocked: (blockers: ContentUsageBlocker[]) => void
}): Promise<void> {
  if (input.setId === CREATURE_TYPE_SET_ID) {
    await submitCreatureTypeVocabularyEntrySheet({
      values: input.values as CreatureTypeVocabularyEntrySheetFormValues,
      isEdit: input.isEdit,
      entry: input.entry,
      campaignId: input.campaignId,
      fields: input.fields ?? [],
      form: input.form,
      creatureTypeQueryReadiness: input.creatureTypeQueryReadiness,
      onResult: input.onResult,
      onBlocked: input.onBlocked,
    })
    return
  }

  const nextStatus = vocabularyStatusFromAvailable(input.values.available)
  const formValues = vocabularyEntryFormValuesFromSheet(input.setId, input.values, nextStatus)

  if (input.isEdit && input.entry) {
    const allowed = await assertVocabularyDisableAllowedForSheetEdit({
      campaignId: input.campaignId,
      setId: input.setId,
      entry: input.entry,
      nextStatus,
      onBlocked: input.onBlocked,
    })
    if (!allowed) {
      return
    }

    await input.onResult({
      kind: 'patch',
      patch: {
        label: formValues.label,
        description: formValues.description || undefined,
        status: formValues.status,
        ...(formValues.languageAffinities !== undefined
          ? { languageAffinities: formValues.languageAffinities }
          : {}),
      },
    })
    return
  }

  await input.onResult({ kind: 'create', values: formValues })
}

export function resolveVocabularyEntrySheetHeadline(
  isEdit: boolean,
  createLabel: string,
  entry?: VocabularyOptionWithUsage,
): string {
  if (!isEdit) {
    return createLabel
  }

  return `Edit ${entry?.label?.trim() || entry?.id || 'vocabulary entry'}`
}
