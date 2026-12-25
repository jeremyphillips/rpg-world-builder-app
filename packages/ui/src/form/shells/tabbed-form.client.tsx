'use client'

import * as React from 'react'
import type { DefaultValues, FieldErrors, FieldValues, UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'

import { SchemaFormShell } from './schema-form-shell.client'
import {
  SchemaFormReactiveFooter,
  SchemaFormReactiveHeader,
} from './schema-form-reactive-chrome.client'
import { type FileFieldPropsMap, type FormItem, type FormValueSync } from '../field-config'
import { DEFAULT_FORM_DENSITY, type FormDensity } from '../form-density'
import { FormValueSyncEffects } from '../chrome/form-value-sync-effects.client'
import type { FormUiContextValue, FormValidationPresentation } from '../context/form-ui.context'
import type { FormIssue } from '../errors/form-issue.types'
import { paintFormIssuesOnRhf } from '../errors/paint-form-issues-on-rhf.lib'
import { routeFormIssues } from '../errors/route-form-issues.lib'
import { supplementPublishInvalidIssues } from '../errors/supplement-publish-invalid-issues.lib'
import { evaluateFormSchema } from '../lifecycle/form-schema-evaluator'
import { cancelPendingInvalidSubmitFocus } from '../config/invalid-submit-focus-generation.lib'
import { navigateTabbedFormInvalidSubmit } from './navigate-tabbed-form-invalid-submit.client'
import { TabbedFormChromeContext } from './tabbed-form-chrome.context'
import type { ValidateSilently } from '../context/form-ui.context'
import { TabbedFormErrorSummary } from './tabbed-form-error-summary.client'
import { cn } from '../../lib/utils'
import { FormShellValidationSummaryPortal } from '../chrome/form-shell-footer.context'
import {
  buildFormShellExternalFooterContent,
  formShellLayoutFormFlexClassName,
  resolveFormShellLayoutMode,
} from './form-shell-layout.lib'
import { FormShellChildren } from './form-shell-children.client'
import { collectTabbedFormResolverItems, type TabbedFormTab } from './tabbed-form-panels.lib'
import {
  resolveTabbedFormShellClassName,
  TabbedFormPanels,
  TABBED_FORM_SECTIONS_ARIA_LABEL,
} from './tabbed-form-panels.client'
import { useTabbedFormSetup } from './tabbed-form-setup.client'

export type { TabbedFormTab }
export { collectTabbedFormResolverItems, TABBED_FORM_SECTIONS_ARIA_LABEL }

export interface TabbedFormProps<TFieldValues extends FieldValues> {
  /** Merged Zod schema covering all tabs' fields combined. */
  schema: ZodType<TFieldValues>
  tabs: TabbedFormTab[]
  /**
   * Called with validated values when the global save button is submitted. The
   * second argument is the form instance — use it to surface server-side field
   * errors via `form.setError`.
   */
  onSubmit: (values: TFieldValues, form: UseFormReturn<TFieldValues>) => void | Promise<void>
  /** Pre-populate fields; merged on top of per-type synthesized defaults. */
  defaultValues?: DefaultValues<TFieldValues>
  /** Form-level error shown in the sticky actions bar (or below tabs when sticky is off). */
  formError?: string | null
  /**
   * Content rendered after the tabs (typically a save button). Pass a function
   * to read live form state (e.g. `formState.isSubmitting`).
   */
  footer?: React.ReactNode | ((form: UseFormReturn<TFieldValues>) => React.ReactNode)
  /**
   * Content rendered inside the form before the section control. Pass a function to
   * read form state (e.g. for hoisted identity fields above sections).
   */
  header?: React.ReactNode | ((form: UseFormReturn<TFieldValues>) => React.ReactNode)
  /** Optional id for the `<form>` element. */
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
  className?: string
  /** react-hook-form trigger mode. Defaults to `'onSubmit'`. */
  mode?: 'onSubmit' | 'onChange' | 'onBlur' | 'onTouched' | 'all'
  /**
   * Section density for top-level fields/groups. Defaults to {@link DEFAULT_FORM_DENSITY}.
   * Array sections default to `compact` regardless. Pass `compact` for the 16px / sm scale.
   */
  density?: FormDensity
  /**
   * When true (default), the section control sticks to the top and the footer sticks to
   * the bottom while scrolling long panels.
   */
  stickyChrome?: boolean
  /** Extra classes merged onto the sticky section-control wrapper (overrides default surface). */
  stickyTabsClassName?: string
  /** Extra classes merged onto the sticky actions bar (overrides default surface). */
  stickyActionsBarClassName?: string
  /** Extra classes merged onto the bounded scroll body (e.g. top inset that scrolls with content). */
  scrollBodyClassName?: string
  /**
   * When true, fields grow with the page and the actions bar sticks during ancestor
   * scroll instead of using a bounded inner scroll body.
   */
  documentScroll?: boolean
  /** Wrap tab chrome and panels (e.g. `<Sheet.Body>` in a drawer layout). */
  contentWrapper?: (content: React.ReactNode) => React.ReactNode
  /**
   * Publish footer semantics to a sibling {@link FormShellFooterSlot} inside overlay
   * shell chrome. Requires an ancestor {@link FormShellFooterScope}.
   */
  externalFooter?: boolean
  /** Patches form values when configured driver fields change after initial mount. */
  valueSyncs?: FormValueSync[]
  /** See `FormProps['validationPresentation']`. */
  validationPresentation?: FormValidationPresentation
  /** Live publish issues for content-form presentation after a failed publish attempt. */
  hasAttemptedPublish?: boolean
  onMarkPublishAttempted?: () => void
  publishPresentationIssues?: FormIssue[]
  publishPresentationEnabled?: boolean
  /** Clears parent-owned publish/submit presentation flags after save or discard. */
  onResetValidationPresentation?: () => void
  /**
   * Optional right-column content rendered inside `FormProvider` (e.g. a preview
   * rail). Hidden below `xl`; the footer stays in the form column.
   */
  aside?: React.ReactNode
  /**
   * Trailing control on the sticky tab/SegmentedControl row (e.g. a compact
   * Preview trigger below `xl`).
   */
  tabRowTrailing?: React.ReactNode
  /**
   * Return false to keep the current tab. Used by leave guards that must focus
   * an in-panel action instead of navigating. Validation-directed navigation
   * does not call this callback.
   */
  onBeforeActiveTabChange?: (nextTabId: string) => boolean
  /**
   * When set and matching a tab id, that tab is selected on the initial mount only.
   * Does not track later prop changes — use {@link activeTabId} for URL-driven selection.
   */
  defaultActiveTabId?: string
  /**
   * Controlled active tab id. Pair with {@link onActiveTabChange} so the parent owns
   * selection (e.g. search params) without remounting the form.
   */
  activeTabId?: string
  /** Notified when the active tab changes from any navigation path. */
  onActiveTabChange?: (tabId: string) => void
  /** Wraps field chrome inside {@link FormProvider} for adopted producer sessions. */
  producerBoundary?: React.ComponentType<{ children: React.ReactNode }>
}

/**
 * A schema-driven form with a tabbed layout. All tabs share a single
 * `useForm` instance over a merged schema; the save button and any form-level
 * error are rendered outside the tab panels in a sticky actions bar by default.
 */
export function TabbedForm<TFieldValues extends FieldValues>({
  schema,
  tabs,
  onSubmit,
  defaultValues,
  formError,
  footer,
  header,
  id,
  uiStateKey,
  fileFieldProps,
  className,
  mode,
  density = DEFAULT_FORM_DENSITY,
  stickyChrome = true,
  stickyTabsClassName,
  stickyActionsBarClassName,
  scrollBodyClassName,
  documentScroll = false,
  contentWrapper,
  externalFooter = false,
  valueSyncs,
  validationPresentation,
  hasAttemptedPublish,
  onMarkPublishAttempted,
  publishPresentationIssues,
  publishPresentationEnabled,
  onResetValidationPresentation,
  aside,
  tabRowTrailing,
  onBeforeActiveTabChange,
  defaultActiveTabId,
  activeTabId: controlledActiveTabId,
  onActiveTabChange,
  producerBoundary,
}: TabbedFormProps<TFieldValues>) {
  const generatedFormId = React.useId()
  const formId = id ?? generatedFormId
  const [uncontrolledActiveTabId, setUncontrolledActiveTabId] = React.useState(() => {
    if (defaultActiveTabId && tabs.some((tab) => tab.id === defaultActiveTabId)) {
      return defaultActiveTabId
    }
    return tabs[0]?.id ?? ''
  })
  const activeTabId =
    controlledActiveTabId !== undefined ? controlledActiveTabId : uncontrolledActiveTabId

  const commitActiveTabId = React.useCallback(
    (nextTabId: string) => {
      if (controlledActiveTabId === undefined) {
        setUncontrolledActiveTabId(nextTabId)
      }
      onActiveTabChange?.(nextTabId)
    },
    [controlledActiveTabId, onActiveTabChange],
  )

  const setActiveTabIdForValidation = React.useCallback(
    (nextTabId: string) => {
      commitActiveTabId(nextTabId)
    },
    [commitActiveTabId],
  )

  const setActiveTabIdForUser = React.useCallback(
    (nextTabId: string) => {
      if (onBeforeActiveTabChange && !onBeforeActiveTabChange(nextTabId)) return
      if (nextTabId !== activeTabId) {
        cancelPendingInvalidSubmitFocus()
      }
      commitActiveTabId(nextTabId)
    },
    [activeTabId, commitActiveTabId, onBeforeActiveTabChange],
  )

  if (tabs.length > 0 && !tabs.some((tab) => tab.id === activeTabId)) {
    const fallbackTabId = tabs[0]?.id
    if (fallbackTabId && fallbackTabId !== activeTabId) {
      commitActiveTabId(fallbackTabId)
    }
  }
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = React.useState(false)
  const markSubmitAttempted = React.useCallback(() => {
    setHasAttemptedSubmit(true)
  }, [])
  const { form, formDefaults, validateSilently, evaluateFormProgressive } = useTabbedFormSetup({
    schema,
    tabs,
    defaultValues,
    mode,
  })
  const allFields = React.useMemo(() => collectTabbedFormResolverItems(tabs), [tabs])
  const tabbedChrome = React.useMemo(
    () => ({
      formId,
      tabs,
      activeTabId,
      /** Validation-directed tab switches (e.g. publish navigation). Skips leave guards. */
      setActiveTabId: setActiveTabIdForValidation,
    }),
    [formId, tabs, activeTabId, setActiveTabIdForValidation],
  )
  const resolvedFooter = <SchemaFormReactiveFooter footer={footer} form={form} />
  const resolvedHeader = <SchemaFormReactiveHeader header={header} form={form} />
  const handleInvalidSubmit = React.useCallback(
    (
      invalidForm: UseFormReturn<TFieldValues>,
      fields: FormItem[],
      invalidFormId: string,
      ui: Pick<
        FormUiContextValue,
        | 'markSubmitAttempted'
        | 'markPublishAttempted'
        | 'publishPresentationEnabled'
        | 'addValidationSessionExpandKeys'
        | 'recordInvalidSubmitCanonicalIssues'
      >,
      errors: FieldErrors<TFieldValues>,
    ) => {
      let canonicalIssues: FormIssue[] | undefined
      if (publishPresentationEnabled) {
        const formValues = invalidForm.getValues() as Record<string, unknown>
        const evaluation = evaluateFormSchema(schema as ZodType, formValues, {
          items: fields,
          formValues,
        })
        if (evaluation.kind === 'invalid' && evaluation.issues.length > 0) {
          const callerBaseline = (defaultValues ?? {}) as Record<string, unknown>
          canonicalIssues = supplementPublishInvalidIssues(
            schema as ZodType,
            formValues,
            fields,
            callerBaseline,
            routeFormIssues(evaluation.issues, fields, formValues),
          )
          paintFormIssuesOnRhf(invalidForm, canonicalIssues)
        }
      }

      navigateTabbedFormInvalidSubmit(
        invalidForm,
        fields,
        invalidFormId,
        tabs,
        ui,
        errors,
        setActiveTabIdForValidation,
        activeTabId,
        canonicalIssues,
      )
    },
    [
      activeTabId,
      defaultValues,
      publishPresentationEnabled,
      schema,
      setActiveTabIdForValidation,
      tabs,
    ],
  )

  const validationSummary = (
    <TabbedFormErrorSummary
      tabs={tabs}
      fields={allFields}
      formId={formId}
      onActiveTabChange={setActiveTabIdForValidation}
    />
  )

  const layoutMode = resolveFormShellLayoutMode({
    sticky: stickyChrome,
    documentScroll,
    externalFooter,
  })

  const externalFooterContent = React.useMemo(
    () =>
      externalFooter
        ? buildFormShellExternalFooterContent(formId, formError, resolvedFooter, {
            validationSummaryPortaled: true,
          })
        : null,
    [externalFooter, formError, formId, resolvedFooter],
  )

  const panels = (
    <TabbedFormPanels
      tabs={tabs}
      formId={formId}
      activeTabId={activeTabId}
      onActiveTabChange={setActiveTabIdForUser}
      stickyChrome={stickyChrome}
      stickyTabsClassName={stickyTabsClassName}
      tabRowTrailing={tabRowTrailing}
    />
  )

  return (
    <TabbedFormChromeContext.Provider value={tabbedChrome}>
      <SchemaFormShell
        form={form}
        initialBaseline={formDefaults}
        documentBaseline={defaultValues}
        formId={formId}
        fields={allFields}
        fileFieldProps={fileFieldProps}
        uiStateKey={uiStateKey}
        density={density}
        validationPresentation={validationPresentation}
        hasAttemptedSubmit={hasAttemptedSubmit}
        onMarkSubmitAttempted={markSubmitAttempted}
        hasAttemptedPublish={hasAttemptedPublish}
        onMarkPublishAttempted={onMarkPublishAttempted}
        publishPresentationIssues={publishPresentationIssues}
        publishPresentationEnabled={publishPresentationEnabled}
        onResetValidationPresentation={onResetValidationPresentation}
        validateSilently={validateSilently as ValidateSilently}
        evaluateFormProgressive={evaluateFormProgressive}
        producerBoundary={producerBoundary}
        onInvalidSubmit={handleInvalidSubmit}
        onSubmit={onSubmit}
        externalFooter={externalFooter}
        externalFooterContent={externalFooterContent}
        className={cn(
          formShellLayoutFormFlexClassName(layoutMode),
          resolveTabbedFormShellClassName(className, stickyChrome, externalFooter),
        )}
      >
        {valueSyncs && valueSyncs.length > 0 ? (
          <FormValueSyncEffects valueSyncs={valueSyncs} />
        ) : null}
        {externalFooter ? (
          <FormShellValidationSummaryPortal>{validationSummary}</FormShellValidationSummaryPortal>
        ) : null}
        <FormShellChildren
          formId={formId}
          fields={allFields}
          mainContent={panels}
          scrollBodyClassName={scrollBodyClassName}
          externalFooter={externalFooter}
          sticky={stickyChrome}
          documentScroll={documentScroll}
          formError={formError}
          validationSummary={externalFooter ? undefined : validationSummary}
          header={resolvedHeader}
          contentWrapper={contentWrapper}
          footer={resolvedFooter}
          aside={aside}
          actionsBarClassName={stickyActionsBarClassName}
          bodyFooterSpacingClassName={layoutMode === 'plain' ? 'space-y-6' : undefined}
        />
      </SchemaFormShell>
    </TabbedFormChromeContext.Provider>
  )
}
