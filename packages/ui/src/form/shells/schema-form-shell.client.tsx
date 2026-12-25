'use client'

import * as React from 'react'
import {
  FormProvider,
  type DefaultValues,
  type FieldErrors,
  type FieldValues,
} from 'react-hook-form'

import { FileFieldPropsProvider } from '../context/file-field-props.context'
import { FormSectionContext } from '../context/form-section.context'
import { DEFAULT_FORM_DENSITY, type FormDensity } from '../form-density'
import {
  FormUiContext,
  FormUiProvider,
  type FormUiContextValue,
  type FormValidationPresentation,
  type ValidateSilently,
} from '../context/form-ui.context'
import type { FormIssue } from '../errors/form-issue.types'
import { flattenFormIssues } from '../errors/flatten-form-issues'
import type { FileFieldPropsMap, FormItem } from '../field-config'
import { RelationshipArrayControllerProvider } from '../context/relationship-array-controller.context'
import { RelationshipArrayPickerHost } from './relationship-array-picker-host.client'
import { FieldCommitSchedulerProvider } from '../session/field-commit-scheduler.context'
import { useArrayFieldErrorRemapOnIdentityChange } from '../session/use-array-field-error-remap-on-identity-change.client'
import { navigateInvalidSubmit } from '../config/navigate-invalid-submit.client'
import {
  FormShellFooterPublisher,
  type FormShellExternalFooterContent,
  type FormShellFooterModel,
} from '../chrome/form-shell-footer.context'
import type { SchemaFormRequestSubmit } from '../schema-form-request-submit.types'
import {
  FormSessionBaselineProvider,
  useSchemaFormBaseline,
} from '../session/form-session-baseline.client'
import type { SchemaFormUseFormReturn } from './schema-form-rhf-setup.client'

export type {
  SchemaFormRequestSubmit,
  SchemaFormSubmitHandler,
} from '../schema-form-request-submit.types'

type SchemaFormSubmitContextValue<TFieldValues extends FieldValues> = {
  requestSubmit: SchemaFormRequestSubmit<TFieldValues>
}

const SchemaFormSubmitContext =
  React.createContext<SchemaFormSubmitContextValue<FieldValues> | null>(null)

/** Imperative submit with the same invalid-submit navigation as the primary form submit. */
export function useSchemaFormSubmit<
  TFieldValues extends FieldValues = FieldValues,
>(): SchemaFormSubmitContextValue<TFieldValues> | null {
  return React.useContext(
    SchemaFormSubmitContext,
  ) as SchemaFormSubmitContextValue<TFieldValues> | null
}

interface SchemaFormShellProps<TFieldValues extends FieldValues> {
  form: SchemaFormUseFormReturn<TFieldValues>
  /** Mount baseline for session divergence — merged defaults passed into `useForm`. */
  initialBaseline?: DefaultValues<TFieldValues>
  /** Persisted document baseline before mount-synthesized field defaults (publish supplement). */
  documentBaseline?: DefaultValues<TFieldValues>
  formId: string
  fields: FormItem[]
  fileFieldProps?: FileFieldPropsMap
  /** Scopes persisted form UI state to a stable form instance. */
  uiStateKey?: string
  /** Section density for top-level fields/groups. Defaults to `comfortable`. */
  density?: FormDensity
  validationPresentation?: FormValidationPresentation
  /** Shared submit-attempt flag for tabbed layouts; see `FormUiProvider`. */
  hasAttemptedSubmit?: boolean
  onMarkSubmitAttempted?: () => void
  hasAttemptedPublish?: boolean
  onMarkPublishAttempted?: () => void
  publishPresentationIssues?: FormIssue[]
  publishPresentationEnabled?: boolean
  validateSilently?: ValidateSilently
  evaluateFormProgressive?: FormUiContextValue['evaluateFormProgressive']
  onResetValidationPresentation?: () => void
  onSubmit: (values: TFieldValues, form: SchemaFormUseFormReturn<TFieldValues>) => void
  /** Overrides default failed-submit navigation (expand keys + focus). */
  onInvalidSubmit?: (
    form: SchemaFormUseFormReturn<TFieldValues>,
    fields: FormItem[],
    formId: string,
    ui: Pick<
      FormUiContextValue,
      | 'markSubmitAttempted'
      | 'markPublishAttempted'
      | 'publishPresentationEnabled'
      | 'addValidationSessionExpandKeys'
      | 'recordInvalidSubmitCanonicalIssues'
    >,
    errors: FieldErrors<TFieldValues>,
  ) => void
  className?: string | undefined
  /** When true, the `<form>` wraps body content only; footer publishers render outside it. */
  externalFooter?: boolean
  /** Footer chrome published to {@link FormShellFooterSlot} when {@link externalFooter} is true. */
  externalFooterContent?: FormShellExternalFooterContent | null
  children: React.ReactNode
  /**
   * Optional wrapper inside {@link FormProvider} around field chrome so adopted
   * producer sessions surround presentation hooks.
   */
  producerBoundary?: React.ComponentType<{ children: React.ReactNode }>
}

function SchemaFormExternalFooterPublisher<TFieldValues extends FieldValues>({
  content,
  requestSubmit,
}: {
  content: FormShellExternalFooterContent
  requestSubmit: SchemaFormRequestSubmit<TFieldValues>
}) {
  const model = React.useMemo(
    (): FormShellFooterModel => ({
      formId: content.formId,
      footer: content.footer,
      formError: content.formError,
      validationSummary: content.validationSummary,
      validationSummaryPortaled: content.validationSummaryPortaled,
      requestSubmit: requestSubmit as FormShellFooterModel['requestSubmit'],
    }),
    [content, requestSubmit],
  )

  return <FormShellFooterPublisher model={model} />
}

function SchemaFormElement<TFieldValues extends FieldValues>({
  form,
  formId,
  fields,
  onSubmit,
  onInvalidSubmit,
  className,
  externalFooter,
  externalFooterContent,
  children,
}: Pick<
  SchemaFormShellProps<TFieldValues>,
  | 'form'
  | 'formId'
  | 'fields'
  | 'onSubmit'
  | 'onInvalidSubmit'
  | 'className'
  | 'externalFooter'
  | 'externalFooterContent'
  | 'children'
>) {
  const ui = React.useContext(FormUiContext)

  const runSubmitHandler = React.useCallback(
    async (
      values: TFieldValues,
      handler: (
        values: TFieldValues,
        form: SchemaFormUseFormReturn<TFieldValues>,
      ) => void | Promise<void>,
    ) => {
      try {
        await handler(values, form)
      } catch {
        // Submit adapters surface root/field errors before rejecting.
      }
    },
    [form],
  )

  const requestSubmit = React.useCallback<SchemaFormRequestSubmit<TFieldValues>>(
    (handler, onInvalid) => {
      const resolvedHandler = handler ?? onSubmit
      ui.notifySubmitValidationStarted()
      void form.handleSubmit(
        (values) => runSubmitHandler(values, resolvedHandler),
        (errors) => {
          onInvalid?.(flattenFormIssues(errors)[0]?.message)
          if (onInvalidSubmit) {
            onInvalidSubmit(form, fields, formId, ui, errors)
            return
          }
          navigateInvalidSubmit(form, fields, formId, ui, errors)
        },
      )()
    },
    [fields, form, formId, onInvalidSubmit, onSubmit, runSubmitHandler, ui],
  )

  const submitContext = React.useMemo(() => ({ requestSubmit }), [requestSubmit])

  const formElement = (
    <form
      id={formId}
      noValidate
      onSubmit={(event) => {
        ui.notifySubmitValidationStarted()
        void form.handleSubmit(
          (values) => runSubmitHandler(values, onSubmit),
          (errors) => {
            if (onInvalidSubmit) {
              onInvalidSubmit(form, fields, formId, ui, errors)
              return
            }
            navigateInvalidSubmit(form, fields, formId, ui, errors)
          },
        )(event)
      }}
      className={className}
    >
      {children}
    </form>
  )

  return (
    <SchemaFormSubmitContext.Provider
      value={submitContext as SchemaFormSubmitContextValue<FieldValues>}
    >
      {externalFooter ? (
        <>
          {formElement}
          {externalFooterContent ? (
            <SchemaFormExternalFooterPublisher
              content={externalFooterContent}
              requestSubmit={requestSubmit}
            />
          ) : null}
        </>
      ) : (
        formElement
      )}
    </SchemaFormSubmitContext.Provider>
  )
}

/** Shared FormProvider + schema-driven form element wrapper for Form and TabbedForm. */
function SchemaFormArrayFieldErrorRemap() {
  useArrayFieldErrorRemapOnIdentityChange()
  return null
}

function SchemaFormShellBaselineBridge<TFieldValues extends FieldValues>({
  form,
  initialBaseline,
  documentBaseline,
  fields,
  children,
}: {
  form: SchemaFormUseFormReturn<TFieldValues>
  initialBaseline?: DefaultValues<TFieldValues>
  documentBaseline?: DefaultValues<TFieldValues>
  fields: FormItem[]
  children: React.ReactNode
}) {
  if (!initialBaseline) return children

  return (
    <SchemaFormShellBaselineActive
      form={form}
      initialBaseline={initialBaseline}
      documentBaseline={documentBaseline}
      fields={fields}
    >
      {children}
    </SchemaFormShellBaselineActive>
  )
}

function SchemaFormShellBaselineActive<TFieldValues extends FieldValues>({
  form,
  initialBaseline,
  documentBaseline,
  fields,
  children,
}: {
  form: SchemaFormUseFormReturn<TFieldValues>
  initialBaseline: DefaultValues<TFieldValues>
  documentBaseline?: DefaultValues<TFieldValues>
  fields: FormItem[]
  children: React.ReactNode
}) {
  const sessionBaseline = useSchemaFormBaseline(form, initialBaseline, fields, documentBaseline)
  return (
    <FormSessionBaselineProvider value={sessionBaseline}>{children}</FormSessionBaselineProvider>
  )
}

export function SchemaFormShell<TFieldValues extends FieldValues>({
  form,
  initialBaseline,
  documentBaseline,
  formId,
  fields,
  fileFieldProps,
  uiStateKey,
  density = DEFAULT_FORM_DENSITY,
  validationPresentation = 'progressive',
  hasAttemptedSubmit,
  onMarkSubmitAttempted,
  hasAttemptedPublish,
  onMarkPublishAttempted,
  publishPresentationIssues,
  publishPresentationEnabled,
  validateSilently,
  evaluateFormProgressive,
  onResetValidationPresentation,
  onSubmit,
  onInvalidSubmit,
  className,
  externalFooter,
  externalFooterContent,
  producerBoundary: ProducerBoundary,
  children,
}: SchemaFormShellProps<TFieldValues>) {
  const sectionContext = React.useMemo(() => ({ depth: 0, namedGroupDepth: 0, density }), [density])

  const fieldTree = (
    <RelationshipArrayControllerProvider>
      <RelationshipArrayPickerHost fields={fields} />
      <FormSectionContext.Provider value={sectionContext}>{children}</FormSectionContext.Provider>
    </RelationshipArrayControllerProvider>
  )

  return (
    <FormProvider {...form}>
      <FileFieldPropsProvider value={fileFieldProps ?? {}}>
        <FormUiProvider
          uiStateKey={uiStateKey}
          fields={fields}
          validationPresentation={validationPresentation}
          hasAttemptedSubmit={hasAttemptedSubmit}
          onMarkSubmitAttempted={onMarkSubmitAttempted}
          hasAttemptedPublish={hasAttemptedPublish}
          onMarkPublishAttempted={onMarkPublishAttempted}
          publishPresentationIssues={publishPresentationIssues}
          publishPresentationEnabled={publishPresentationEnabled}
          validateSilently={validateSilently}
          evaluateFormProgressive={evaluateFormProgressive}
          onResetValidationPresentation={onResetValidationPresentation}
        >
          <FieldCommitSchedulerProvider>
            <SchemaFormArrayFieldErrorRemap />
            <SchemaFormShellBaselineBridge
              form={form}
              initialBaseline={initialBaseline}
              documentBaseline={documentBaseline}
              fields={fields}
            >
              <SchemaFormElement
                form={form}
                formId={formId}
                fields={fields}
                onSubmit={onSubmit}
                onInvalidSubmit={onInvalidSubmit}
                className={className}
                externalFooter={externalFooter}
                externalFooterContent={externalFooterContent}
              >
                {ProducerBoundary ? <ProducerBoundary>{fieldTree}</ProducerBoundary> : fieldTree}
              </SchemaFormElement>
            </SchemaFormShellBaselineBridge>
          </FieldCommitSchedulerProvider>
        </FormUiProvider>
      </FileFieldPropsProvider>
    </FormProvider>
  )
}

export function resolveSchemaFormFooter<TFieldValues extends FieldValues>(
  footer: React.ReactNode | ((form: SchemaFormUseFormReturn<TFieldValues>) => React.ReactNode),
  form: SchemaFormUseFormReturn<TFieldValues>,
): React.ReactNode {
  return typeof footer === 'function' ? footer(form) : footer
}
