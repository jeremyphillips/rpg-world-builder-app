'use client'

import * as React from 'react'
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form'
import type { ZodType } from 'zod'

import type { ValidateSilently } from '../context/form-ui.context'
import { createMemoizedFormEvaluator } from '../lifecycle/memoized-form-evaluator.lib'
import {
  touchSchemaFormDirtySnapshot,
  useMountCapturedSchemaFormDefaults,
  useSchemaFormResolver,
  useSchemaFormValidateSilently,
} from './schema-form-rhf-setup.client'
import { collectTabbedFormResolverItems, type TabbedFormTab } from './tabbed-form-panels.lib'
import { warnHeaderOnlyTabValidationWiring } from './warn-header-only-tab-validation-wiring'

interface UseTabbedFormSetupOptions<TFieldValues extends FieldValues> {
  schema: ZodType<TFieldValues>
  tabs: TabbedFormTab[]
  defaultValues?: DefaultValues<TFieldValues>
  mode?: 'onSubmit' | 'onChange' | 'onBlur' | 'onTouched' | 'all'
}

/**
 * Resolver, defaults, and RHF instance for `<TabbedForm>`. Resolver items use header-only
 * `errorPaths` via {@link collectTabbedFormResolverItems}. Registration policy intentionally
 * omits `shouldUnregister` ({@link TABBED_FORM_RHF_SHOULD_UNREGISTER}); see
 * `form-rhf-registration-policy.lib.ts`.
 */
export function useTabbedFormSetup<TFieldValues extends FieldValues>({
  schema,
  tabs,
  defaultValues,
  mode,
}: UseTabbedFormSetupOptions<TFieldValues>) {
  const allItems = React.useMemo(() => tabs.flatMap((tab) => tab.fields), [tabs])
  const resolverItems = React.useMemo(() => collectTabbedFormResolverItems(tabs), [tabs])

  const resolver = useSchemaFormResolver(schema, resolverItems)
  const formDefaults = useMountCapturedSchemaFormDefaults(allItems, defaultValues)

  const form = useForm<TFieldValues>({
    resolver,
    defaultValues: formDefaults,
    mode,
  })
  touchSchemaFormDirtySnapshot(form)

  React.useEffect(() => {
    warnHeaderOnlyTabValidationWiring(tabs)
  }, [tabs])

  const validateSilently = useSchemaFormValidateSilently(schema, resolverItems)
  const evaluateFormProgressive = React.useMemo(
    () => createMemoizedFormEvaluator(schema, resolverItems),
    [schema, resolverItems],
  )

  return {
    form,
    formDefaults,
    validateSilently: validateSilently as ValidateSilently,
    evaluateFormProgressive,
  }
}
