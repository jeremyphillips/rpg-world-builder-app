import { useEffect, useMemo, useRef, useState } from 'react'
import { useFormContext, useWatch, type FieldValues } from 'react-hook-form'
import type { ZodType } from 'zod'
import {
  collectTabbedFormResolverItems,
  getFormPersistedSessionBaseline,
  resolveTabValidationState,
  supplementPublishInvalidIssues,
  type FormIssue,
  type FormItem,
  type TabbedFormTab,
} from '@rpg/ui/form'

import { evaluateContentPublishFormIssues } from './content-publish-validation.lib'

const DEFAULT_DEBOUNCE_MS = 300

export type ContentPublishValidation = {
  isPublishReady: boolean
  issues: FormIssue[]
  invalidTabIds: ReadonlySet<string>
  isChecking: boolean
}

function computePublishValidation<TValues extends FieldValues>(
  schema: ZodType<TValues>,
  values: TValues,
  tabs: TabbedFormTab[],
  fields: FormItem[],
  sessionBaseline: Record<string, unknown>,
): Pick<ContentPublishValidation, 'isPublishReady' | 'issues' | 'invalidTabIds'> {
  const issues = evaluateContentPublishFormIssues(schema, values, fields)
  if (!issues) {
    return { isPublishReady: true, issues: [], invalidTabIds: new Set() }
  }
  const resolvedIssues = supplementPublishInvalidIssues(
    schema,
    values as Record<string, unknown>,
    fields,
    sessionBaseline,
    issues,
  )
  const tabStates = resolveTabValidationState(resolvedIssues, tabs, fields)
  return {
    isPublishReady: false,
    issues: resolvedIssues,
    invalidTabIds: new Set(
      tabStates.filter((state) => state.count > 0).map((state) => state.tabId),
    ),
  }
}

/**
 * Debounced silent publish-schema parse. Never writes form state.
 * Owned by content forms — feeds tab badges, field overlay, and the preview rail.
 */
export function useContentPublishValidation<TValues extends FieldValues>({
  schema,
  tabs,
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: {
  schema: ZodType<TValues>
  tabs: TabbedFormTab[]
  debounceMs?: number
}): ContentPublishValidation {
  const { control, formState, getValues } = useFormContext<TValues>()
  const watchedValues = useWatch({ control })
  const valuesSnapshot = JSON.stringify(watchedValues)
  const fields = useMemo(() => collectTabbedFormResolverItems(tabs), [tabs])
  const publishSupplementBaseline = useMemo(
    () =>
      (getFormPersistedSessionBaseline(control) ?? formState.defaultValues ?? {}) as Record<
        string,
        unknown
      >,
    [control, formState.defaultValues],
  )

  const [validation, setValidation] = useState<ContentPublishValidation>(() => ({
    ...computePublishValidation(schema, getValues(), tabs, fields, publishSupplementBaseline),
    isChecking: false,
  }))
  const requestIdRef = useRef(0)
  const isFirstRunRef = useRef(true)

  useEffect(() => {
    if (isFirstRunRef.current) {
      isFirstRunRef.current = false
      return
    }

    const requestId = ++requestIdRef.current
    setValidation((current) => ({ ...current, isChecking: true }))

    const timeoutId = setTimeout(() => {
      const next = computePublishValidation(
        schema,
        getValues(),
        tabs,
        fields,
        (getFormPersistedSessionBaseline(control) ?? formState.defaultValues ?? {}) as Record<
          string,
          unknown
        >,
      )
      if (requestId !== requestIdRef.current) return

      setValidation({ ...next, isChecking: false })
    }, debounceMs)

    return () => {
      clearTimeout(timeoutId)
    }
  }, [
    control,
    debounceMs,
    fields,
    formState.defaultValues,
    getValues,
    schema,
    tabs,
    valuesSnapshot,
  ])

  return validation
}
