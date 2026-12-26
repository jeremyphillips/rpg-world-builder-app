import type { FieldValues, UseFormReturn } from 'react-hook-form'
import {
  navigateInvalidSubmit,
  resolveInvalidSubmitNavigationFromIssues,
  type FormActionAttempt,
  type FormIssue,
  type FormItem,
  type FormUiContextValue,
  type FormValidationProducerSession,
} from '@rpg/ui/form'

import { getApiValidationIssues } from '@rpg/contracts'

import {
  applyCanonicalFormIssuesToRhf,
  ingestContentFormValidationIssues,
} from '../../validation/ingest-content-form-validation.lib'
import { apiValidationIssuesToFormIssues } from '../../validation/normalize-content-form-issues.lib'
import type { ContentPreparedWriteProvenance } from './pipeline/content-prepared-write.types'
import { mapWireIssuesToAuthoring } from './pipeline/map-wire-issues-to-authoring.lib'
import { reportUnattributed } from './pipeline/content-form-commit-pipeline.lib'
import type { ContentFormInvalidPresentation } from './content-form-submit-types.lib'

export type ContentFormInvalidSubmitUi = Pick<
  FormUiContextValue,
  | 'markSubmitAttempted'
  | 'markPublishAttempted'
  | 'publishPresentationEnabled'
  | 'addValidationSessionExpandKeys'
  | 'recordInvalidSubmitCanonicalIssues'
>

function resolveFirstInvalidPath<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields: FormItem[],
  formId: string,
  canonicalIssues: readonly FormIssue[],
): string | undefined {
  const getItemValues = (fullName: string, index: number) => {
    const value = form.getValues(`${fullName}.${index}` as never)
    return typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : undefined
  }
  const navigation = resolveInvalidSubmitNavigationFromIssues(canonicalIssues, {
    fields,
    idPrefix: formId,
    getItemValues,
  })
  return navigation?.firstIssue.path
}

export function presentContentFormInvalidSubmit<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  ui: ContentFormInvalidSubmitUi | null,
  presentation: ContentFormInvalidPresentation,
  options: {
    canonicalIssues: readonly FormIssue[]
    firstInvalidPath?: string
  },
): void {
  const { canonicalIssues, firstInvalidPath: firstPathOverride } = options
  const firstPath =
    firstPathOverride ??
    resolveFirstInvalidPath(form, presentation.resolverFields, presentation.formId, canonicalIssues)
  const viewId =
    firstPath && presentation.resolveViewForPath
      ? presentation.resolveViewForPath(firstPath)
      : undefined

  if (viewId && presentation.activateView) {
    presentation.activateView(viewId)
  }

  if (!ui) return

  navigateInvalidSubmit(
    form,
    presentation.resolverFields,
    presentation.formId,
    ui,
    form.formState.errors,
    {
      ...(viewId ? { waitForLayout: true, usePilotRevealBudget: true } : {}),
      canonicalIssues,
    },
  )
}

export function presentPersistValidationFailure<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  error: unknown,
  presentation: ContentFormInvalidPresentation | undefined,
  ui: ContentFormInvalidSubmitUi | null,
  session: FormValidationProducerSession,
  stamp: number,
  provenance: ContentPreparedWriteProvenance = {},
  readCurrent?: () => FormActionAttempt,
): FormValidationProducerSession {
  const apiIssues = getApiValidationIssues(error)
  if (!apiIssues?.length) return session
  // API paths are request space: resolve through this attempt's provenance before ownership.
  const attribution = mapWireIssuesToAuthoring(
    apiValidationIssuesToFormIssues(apiIssues),
    provenance,
  )
  reportUnattributed(attribution.unattributed)
  const routed = attribution.issues
  applyCanonicalFormIssuesToRhf(form, routed)
  const paintStamp = readCurrent?.().stamp ?? stamp
  let nextSession = ingestContentFormValidationIssues(session, 'api', paintStamp, routed)
  // API slot is SSOT for persist rejection; interactive mirrors the same RHF errors.
  nextSession = ingestContentFormValidationIssues(nextSession, 'interactive', paintStamp, [])
  if (presentation) {
    try {
      presentContentFormInvalidSubmit(form, ui, presentation, {
        firstInvalidPath: routed[0]?.path,
        canonicalIssues: routed,
      })
    } catch {
      // Navigation must not discard producer issues already ingested for this attempt.
    }
  }
  return nextSession
}
