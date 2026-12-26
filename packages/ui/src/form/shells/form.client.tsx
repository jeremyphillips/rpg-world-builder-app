'use client'

import * as React from 'react'
import { useForm, type DefaultValues, type FieldValues, type UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'

import { cn } from '../../lib/utils'
import type { FormDensity } from '../form-density'
import { SchemaFormShell } from './schema-form-shell.client'
import {
  SchemaFormReactiveFooter,
  SchemaFormReactiveHeader,
} from './schema-form-reactive-chrome.client'
import { FormShellChildren } from './form-shell-children.client'
import type { ValidateSilently } from '../context/form-ui.context'
import {
  flattenFields,
  type FileFieldPropsMap,
  type FormItem,
  type FormValueSync,
} from '../field-config'
import { FORM_RHF_SHOULD_UNREGISTER } from './form-rhf-registration-policy.lib'
import { makeResolver } from '../config/form-resolver'
import { createMemoizedFormEvaluator } from '../lifecycle/memoized-form-evaluator.lib'
import {
  touchSchemaFormDirtySnapshot,
  useMountCapturedSchemaFormDefaults,
  useSchemaFormValidateSilently,
} from './schema-form-rhf-setup.client'
import { assertOptionalDisclosureFieldConfigs } from '../config/optional-disclosure-config.lib'
import type { FormValidationPresentation } from '../context/form-ui.context'
import {
  buildFormShellExternalFooterContent,
  formShellLayoutFormFlexClassName,
  resolveFormShellLayoutMode,
} from './form-shell-layout.lib'
export interface FormProps<TFieldValues extends FieldValues> {
  /** Zod schema (typically from `@rpg/contracts`) driving validation + types. */
  schema: ZodType<TFieldValues>
  /** Ordered fields/rows/groups to render. */
  fields: FormItem[]
  /**
   * Called with validated, hidden-field-stripped values. The second argument is
   * the form instance — use it to surface server-side field errors, e.g.
   * `form.setError('name', { message: 'Already taken.' })`.
   */
  onSubmit: (values: TFieldValues, form: UseFormReturn<TFieldValues>) => void | Promise<void>
  /** Overrides for the per-type synthesized defaults. */
  defaultValues?: DefaultValues<TFieldValues>
  /** Form-level error rendered as an alert above the fields. */
  formError?: string | null
  /**
   * Actions row (e.g. submit button), rendered after the fields. Pass a function
   * to read form state (e.g. `formState.isSubmitting`) for a pending submit
   * button — useful now that `<Form>` owns `useForm` internally.
   */
  footer?: React.ReactNode | ((form: UseFormReturn<TFieldValues>) => React.ReactNode)
  /**
   * Content rendered inside the form before the fields. Pass a function to read
   * form state (e.g. for hoisted identity fields above a tab strip).
   */
  header?: React.ReactNode | ((form: UseFormReturn<TFieldValues>) => React.ReactNode)
  className?: string
  /** Classes for the fields wrapper; e.g. `formCardContentClass` inside a `FormCard`. */
  contentClassName?: string
  /** Extra classes on the bounded scroll body when `stickyFooter` is true. */
  scrollBodyClassName?: string
  /** Optional id for the `<form>`; also the prefix for generated control ids. */
  id?: string
  /**
   * Scopes persisted form UI state (e.g. array item collapse) to a stable form
   * instance — typically an entity or campaign id.
   */
  uiStateKey?: string
  /**
   * Per-file-field remote preview props (e.g. `existingImageUrl` from a storage key).
   * Keyed by field name; not part of the Zod schema.
   */
  fileFieldProps?: FileFieldPropsMap
  /**
   * react-hook-form validation trigger mode. Defaults to `'onSubmit'`.
   * Use `'onChange'` in wizard steps so `formState.isValid` updates reactively
   * and can drive a disabled Next button.
   */
  mode?: 'onSubmit' | 'onChange' | 'onBlur' | 'onTouched' | 'all'
  /** When true, the footer sticks to the bottom while field content scrolls. */
  stickyFooter?: boolean
  /**
   * Document scroll owns vertical movement. With `stickyFooter`, fields grow naturally and
   * the actions bar sticks during document scroll — no docked inner scroller.
   */
  documentScroll?: boolean
  /**
   * Wrap scrollable field content (e.g. `<DrawerShell.Body>` in composed drawer flows).
   * Pair with {@link externalFooter} so footer content renders in overlay shell chrome.
   */
  contentWrapper?: (content: React.ReactNode) => React.ReactNode
  /**
   * Publish footer semantics to a sibling {@link FormShellFooterSlot} inside overlay
   * shell chrome. Requires an ancestor {@link FormShellFooterScope}.
   */
  externalFooter?: boolean
  /**
   * Section density for top-level fields/groups. Defaults to `comfortable`.
   * Array sections default to `compact` regardless.
   */
  density?: FormDensity
  /** Patches form values when configured driver fields change after initial mount. */
  valueSyncs?: FormValueSync[]
  /**
   * Controls when array row issue chrome appears. Defaults to `progressive` — issue
   * badges on untouched rows appear only after the first failed submit.
   */
  validationPresentation?: FormValidationPresentation
  /** Wraps field chrome inside {@link FormProvider} for adopted producer sessions. */
  producerBoundary?: React.ComponentType<{ children: React.ReactNode }>
}

/**
 * The single react-hook-form-aware surface. Owns the `<form>` + `FormProvider`,
 * synthesizes default values from the field configs, and validates with a
 * resolver that treats hidden fields as optional. Conditional fields subscribe
 * only to their declared `dependsOn` keys, so editing one field never re-renders
 * the whole form.
 */
export function Form<TFieldValues extends FieldValues>({
  schema,
  fields,
  onSubmit,
  defaultValues,
  formError,
  footer,
  header,
  className,
  contentClassName,
  scrollBodyClassName,
  id,
  uiStateKey,
  fileFieldProps,
  mode,
  stickyFooter = false,
  documentScroll = false,
  contentWrapper,
  externalFooter = false,
  density,
  valueSyncs,
  validationPresentation,
  producerBoundary,
}: FormProps<TFieldValues>) {
  const generatedId = React.useId()
  const formId = id ?? generatedId

  const evaluateFormProgressive = React.useMemo(
    () => createMemoizedFormEvaluator(schema, fields),
    [schema, fields],
  )
  const resolver = React.useMemo(
    () => makeResolver<TFieldValues>(schema, fields, evaluateFormProgressive),
    [schema, fields, evaluateFormProgressive],
  )
  const validateSilently = useSchemaFormValidateSilently(schema, fields) as ValidateSilently
  const formDefaults = useMountCapturedSchemaFormDefaults(fields, defaultValues)

  React.useEffect(() => {
    assertOptionalDisclosureFieldConfigs(flattenFields(fields))
  }, [fields])

  const form = useForm<TFieldValues>({
    resolver,
    defaultValues: formDefaults,
    shouldUnregister: FORM_RHF_SHOULD_UNREGISTER,
    mode,
  })
  touchSchemaFormDirtySnapshot(form)

  const resolvedFooter = <SchemaFormReactiveFooter footer={footer} form={form} />
  const resolvedHeader = <SchemaFormReactiveHeader header={header} form={form} />
  const layoutMode = resolveFormShellLayoutMode({
    sticky: stickyFooter,
    documentScroll,
    externalFooter,
  })
  const externalFooterContent = React.useMemo(
    () =>
      externalFooter
        ? buildFormShellExternalFooterContent(formId, formError, resolvedFooter)
        : null,
    [externalFooter, formError, formId, resolvedFooter],
  )

  return (
    <SchemaFormShell
      form={form}
      initialBaseline={formDefaults}
      formId={formId}
      fields={fields}
      fileFieldProps={fileFieldProps}
      uiStateKey={uiStateKey}
      density={density}
      validationPresentation={validationPresentation}
      validateSilently={validateSilently}
      evaluateFormProgressive={evaluateFormProgressive}
      producerBoundary={producerBoundary}
      onSubmit={onSubmit}
      externalFooter={externalFooter}
      externalFooterContent={externalFooterContent}
      className={cn(formShellLayoutFormFlexClassName(layoutMode), className)}
    >
      <FormShellChildren
        formId={formId}
        fields={fields}
        contentClassName={contentClassName}
        scrollBodyClassName={scrollBodyClassName}
        externalFooter={externalFooter}
        sticky={stickyFooter}
        documentScroll={documentScroll}
        formError={formError}
        valueSyncs={valueSyncs}
        header={resolvedHeader}
        contentWrapper={contentWrapper}
        footer={resolvedFooter}
      />
    </SchemaFormShell>
  )
}
