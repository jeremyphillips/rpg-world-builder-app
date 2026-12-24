import { useCallback, useEffect, useRef, useState } from 'react'
import {
  useFormState,
  useWatch,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form'
import {
  getFormSessionBaseline,
  isFormInstanceDiverged,
  isFormSubtreeDiverged,
  useFormBodyUnsaved,
  useFormShellFooterRequestSubmit,
  useFormUiContext,
  useSchemaFormSubmit,
  type SchemaFormRequestSubmit,
} from '@rpg/ui/form'

import { getErrorMessage } from '@rpg/contracts'
import type { FormIssue } from '@rpg/ui/form'

import { applyCanonicalFormIssuesToRhf } from '../../validation/ingest-content-form-validation.lib'
import { draftPublishValidationSurface } from '../../validation/content-draft-publish-validation-surface.ref'

import { useCampaignAccessForm } from '../../../campaign-access/campaign-access-form-state'
import {
  useArmorClassAuthoringDiscard,
  useArmorClassAuthoringSave,
} from './armor-class-authoring-session.lib'
import {
  runCoordinatedContentSave,
  type CoordinatedSaveSavedEvent,
  type SaveResult,
} from './content-save-session.lib'

export type { CoordinatedSaveSavedEvent } from './content-save-session.lib'

export type ContentSaveActionState = {
  saveNotice?: string | null
  hasUnsavedEdits: boolean
  submitDisabled: boolean
  discardDisabled: boolean
  save: () => Promise<void>
  discard: () => void
}

export interface UseContentSaveSessionOptions<TFieldValues extends FieldValues> {
  mode: 'create' | 'edit'
  pending: boolean
  readOnly?: boolean
  form: UseFormReturn<TFieldValues>
  onSubmit: (values: TFieldValues, form: UseFormReturn<TFieldValues>) => Promise<void>
  /** Called once after the full coordinated save session succeeds. */
  onSaved?: (event: CoordinatedSaveSavedEvent) => void
}

function saveBodyViaSchemaForm<TFieldValues extends FieldValues>(
  requestSubmit: SchemaFormRequestSubmit<TFieldValues>,
  onSubmit: UseContentSaveSessionOptions<TFieldValues>['onSubmit'],
  markPublishAttempted: () => void,
): Promise<SaveResult> {
  return new Promise((resolve) => {
    requestSubmit(
      async (values, submitForm) => {
        const publishIssues = draftPublishValidationSurface.current?.(values as FieldValues) as
          | readonly { message?: string }[]
          | null
          | undefined
        if (publishIssues && publishIssues.length > 0) {
          markPublishAttempted()
          applyCanonicalFormIssuesToRhf(submitForm, publishIssues as FormIssue[])
          resolve({
            status: 'invalid',
            message: publishIssues[0]?.message,
          })
          return
        }
        try {
          await onSubmit(values, submitForm)
          resolve({ status: 'saved' })
        } catch (err) {
          resolve({
            status: 'failed',
            error: err instanceof Error ? err : new Error(String(err)),
          })
        }
      },
      (message) => resolve({ status: 'invalid', message }),
    )
  })
}

// fallow-ignore-next-line complexity
export function useContentSaveSession<TFieldValues extends FieldValues>({
  mode,
  pending,
  readOnly = false,
  form,
  onSubmit,
  onSaved,
}: UseContentSaveSessionOptions<TFieldValues>): ContentSaveActionState {
  const campaignAccess = useCampaignAccessForm()
  const { saveWithoutDirty } = useArmorClassAuthoringSave()
  const discardArmorClassAuthoring = useArmorClassAuthoringDiscard()
  const { isSubmitting } = useFormState({ control: form.control })
  const bodyDirty = useFormBodyUnsaved({ control: form.control })
  const schemaFormSubmit = useSchemaFormSubmit<TFieldValues>()
  const footerRequestSubmit = useFormShellFooterRequestSubmit()
  const requestSubmit = schemaFormSubmit?.requestSubmit ?? footerRequestSubmit ?? null
  const { markPublishAttempted, resetValidationPresentation } = useFormUiContext()
  const inFlightRef = useRef(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const onSavedRef = useRef(onSaved)

  useEffect(() => {
    onSavedRef.current = onSaved
  })

  const documentDiverged = isFormInstanceDiverged(form)
  useWatch({ control: form.control, name: 'lair' as Path<TFieldValues> })
  const sessionBaseline =
    getFormSessionBaseline(form.control)?.baseline ?? form.formState.defaultValues
  const lairExperienceDiverged =
    mode === 'edit' &&
    isFormSubtreeDiverged(sessionBaseline, form.getValues() as Record<string, unknown>, 'lair')
  const hasUnsavedEdits =
    mode === 'edit'
      ? bodyDirty ||
        documentDiverged ||
        lairExperienceDiverged ||
        form.formState.isDirty ||
        campaignAccess.isDirty ||
        saveWithoutDirty
      : campaignAccess.isDirty
  const anyPending = pending || campaignAccess.isPending || isSubmitting

  const discard = useCallback(() => {
    setSaveNotice(null)
    if (bodyDirty || saveWithoutDirty) {
      form.reset()
    }
    discardArmorClassAuthoring()
    if (campaignAccess.isDirty) {
      campaignAccess.reset()
    }
    resetValidationPresentation()
  }, [
    bodyDirty,
    campaignAccess,
    discardArmorClassAuthoring,
    form,
    resetValidationPresentation,
    saveWithoutDirty,
  ])

  const save = useCallback(async () => {
    if (mode !== 'edit' || inFlightRef.current || anyPending) {
      return
    }

    const publishIssues = draftPublishValidationSurface.current?.(
      form.getValues() as FieldValues,
    ) as readonly { message?: string }[] | null | undefined
    if (publishIssues && publishIssues.length > 0) {
      markPublishAttempted()
      applyCanonicalFormIssuesToRhf(form, publishIssues as FormIssue[])
      setSaveNotice(
        publishIssues[0]?.message ?? 'Review the validation issues before saving your changes.',
      )
      return
    }

    const accessWasDirty = campaignAccess.isDirty
    const bodyWasDirty = bodyDirty

    inFlightRef.current = true
    setSaveNotice(null)
    try {
      const result = await runCoordinatedContentSave({
        accessWasDirty,
        bodyWasDirty,
        readPendingAvailable: campaignAccess.readPendingAvailable,
        readAccessAvailabilityChanged: campaignAccess.readAccessAvailabilityChanged,
        access: {
          save: () => campaignAccess.save(),
        },
        body: {
          save: async () => {
            if (!requestSubmit) {
              return {
                status: 'failed',
                error: new Error('Form submit context is unavailable.'),
              } satisfies SaveResult
            }
            return saveBodyViaSchemaForm(
              requestSubmit as SchemaFormRequestSubmit<TFieldValues>,
              onSubmit,
              markPublishAttempted,
            )
          },
        },
      })

      if (result.status === 'saved') {
        if (result.saved.bodySaved) {
          resetValidationPresentation()
          // Edit shell paints publish-only issues before persist; save session reset clears that
          // presentation — re-run after microtask so live publish bridge cannot clobber with [].
          queueMicrotask(() => {
            draftPublishValidationSurface.current?.(form.getValues() as FieldValues)
          })
        }
        onSavedRef.current?.(result.saved)
      } else if (result.accessSaved) {
        const detail =
          result.status === 'body_invalid'
            ? result.message
            : result.status === 'body_failed'
              ? getErrorMessage(result.error, 'Could not save.')
              : undefined
        setSaveNotice(
          detail
            ? `Campaign access was saved. Content changes are still unsaved. ${detail}`
            : 'Campaign access was saved. The content changes are still unsaved.',
        )
      } else if (result.status === 'body_invalid') {
        markPublishAttempted()
        setSaveNotice(result.message ?? 'Review the validation issues before saving your changes.')
      } else if (result.status === 'body_failed') {
        setSaveNotice(getErrorMessage(result.error, 'Could not save.'))
      } else if (result.status === 'access_blocked' || result.status === 'access_invalid') {
        setSaveNotice('Review Campaign availability before saving your changes.')
      }
    } finally {
      inFlightRef.current = false
    }
  }, [
    anyPending,
    bodyDirty,
    campaignAccess,
    mode,
    markPublishAttempted,
    onSubmit,
    resetValidationPresentation,
    requestSubmit,
  ])

  if (mode === 'create') {
    return {
      hasUnsavedEdits,
      submitDisabled: pending || readOnly,
      discardDisabled: pending,
      save: async () => {},
      discard: () => {},
    }
  }

  return {
    saveNotice,
    hasUnsavedEdits,
    submitDisabled: anyPending || readOnly || (!hasUnsavedEdits && !saveWithoutDirty),
    discardDisabled: anyPending || readOnly || !hasUnsavedEdits,
    save,
    discard,
  }
}
