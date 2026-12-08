'use client'

import * as React from 'react'
import type { DefaultValues, FieldErrors, FieldValues, UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'

import { resolveSchemaFormFooter, SchemaFormShell } from './schema-form-shell.client'
import { type FileFieldPropsMap, type FormItem, type FormValueSync } from '../field-config'
import type { FormDensity } from '../form-density'
import { FormValueSyncEffects } from '../chrome/form-value-sync-effects.client'
import type { FormUiContextValue, FormValidationPresentation } from '../context/form-ui.context'
import type { FormIssue } from '../errors/form-issue.types'
import { cancelPendingInvalidSubmitFocus } from '../config/invalid-submit-focus-generation.lib'
import { navigateTabbedFormInvalidSubmit } from './navigate-tabbed-form-invalid-submit.client'
import { TabbedFormChromeContext } from './tabbed-form-chrome.context'
import type { ValidateSilently } from '../context/form-ui.context'
import { TabbedFormErrorSummary } from './tabbed-form-error-summary.client'
import { FormRhythmStack } from '../context/form-section.context'
import { DialogPanelScrollRegion } from '../../components/ui/dialog-panel-scroll-region.client'
import { formStickyScrollShellWithDockedFooterClasses } from '../chrome/form-chrome.variants'
import { FormStickyScrollBody } from '../chrome/form-sticky-scroll-body.client'
import { FormScrollBodyTopInset } from '../chrome/form-viewport-scroll-top-inset.client'
import { cn } from '../../lib/utils'
import type { FormShellExternalFooterContent } from '../chrome/form-shell-footer.context'
import { collectTabbedFormResolverItems, type TabbedFormTab } from './tabbed-form-panels.lib'
import {
  resolveTabbedFormShellClassName,
  TabbedFormFooterRegion,
  TabbedFormPanels,
  TABBED_FORM_SECTIONS_ARIA_LABEL,
  useTabbedFormSetup,
} from './tabbed-form-panels.client'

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
   * Section density for top-level fields/groups. Defaults to `compact` (peer stack gap 16px).
   * Array sections default to `compact` regardless. Pass `comfortable` when labels and stack
   * gap should follow the 24px / md presentation scale.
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
   * an in-panel action instead of navigating.
   */
  onBeforeActiveTabChange?: (nextTabId: string) => boolean
  /** When set and matching a tab id, that tab is selected on mount. */
  defaultActiveTabId?: string
  /** Wraps field chrome inside {@link FormProvider} for adopted producer sessions. */
  producerBoundary?: React.ComponentType<{ children: React.ReactNode }>
}

function buildExternalFooterContent(
  formId: string,
  formError: string | null | undefined,
  footer: React.ReactNode,
): FormShellExternalFooterContent | null {
  if (!footer && !formError) {
    return null
  }
  return {
    formId,
    footer,
    formError: formError ?? null,
  }
}

/**
 * A schema-driven form with a tabbed layout. All tabs share a single
 * `useForm` instance over a merged schema; the save button and any form-level
 * error are rendered outside the tab panels in a sticky actions bar by default.
 */
// fallow-ignore-next-line complexity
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
  density = 'compact',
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
  producerBoundary,
}: TabbedFormProps<TFieldValues>) {
  const generatedFormId = React.useId()
  const formId = id ?? generatedFormId
  const [activeTabId, setActiveTabIdState] = React.useState(() => {
    if (defaultActiveTabId && tabs.some((tab) => tab.id === defaultActiveTabId)) {
      return defaultActiveTabId
    }
    return tabs[0]?.id ?? ''
  })
  const setActiveTabId = React.useCallback(
    (nextTabId: string) => {
      if (onBeforeActiveTabChange && !onBeforeActiveTabChange(nextTabId)) return
      if (nextTabId !== activeTabId) {
        cancelPendingInvalidSubmitFocus()
      }
      setActiveTabIdState(nextTabId)
    },
    [activeTabId, onBeforeActiveTabChange],
  )
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = React.useState(false)
  const markSubmitAttempted = React.useCallback(() => {
    setHasAttemptedSubmit(true)
  }, [])
  const { form, validateSilently } = useTabbedFormSetup({ schema, tabs, defaultValues, mode })
  const allFields = React.useMemo(() => collectTabbedFormResolverItems(tabs), [tabs])
  const tabbedChrome = React.useMemo(
    () => ({ formId, tabs, activeTabId, setActiveTabId }),
    [formId, tabs, activeTabId, setActiveTabId],
  )
  const resolvedFooter = resolveSchemaFormFooter(footer, form)
  const resolvedHeader = resolveSchemaFormFooter(header, form)
  const handleInvalidSubmit = React.useCallback(
    (
      invalidForm: UseFormReturn<TFieldValues>,
      fields: FormItem[],
      invalidFormId: string,
      ui: Pick<FormUiContextValue, 'markSubmitAttempted' | 'addValidationSessionExpandKeys'>,
      errors: FieldErrors<TFieldValues>,
    ) => {
      navigateTabbedFormInvalidSubmit(
        invalidForm,
        fields,
        invalidFormId,
        tabs,
        ui,
        errors,
        setActiveTabId,
        activeTabId,
      )
    },
    [activeTabId, tabs],
  )

  const validationSummary = (
    <TabbedFormErrorSummary
      tabs={tabs}
      fields={allFields}
      formId={formId}
      onActiveTabChange={setActiveTabId}
    />
  )

  const externalFooterContent = React.useMemo(
    () => (externalFooter ? buildExternalFooterContent(formId, formError, resolvedFooter) : null),
    [externalFooter, formError, formId, resolvedFooter],
  )

  const panels = (
    <TabbedFormPanels
      tabs={tabs}
      formId={formId}
      activeTabId={activeTabId}
      onActiveTabChange={setActiveTabId}
      stickyChrome={stickyChrome}
      stickyTabsClassName={stickyTabsClassName}
      tabRowTrailing={tabRowTrailing}
    />
  )

  const externalFooterBody = (
    <DialogPanelScrollRegion inset="section">
      <FormRhythmStack>
        {resolvedHeader}
        {panels}
        {validationSummary}
      </FormRhythmStack>
    </DialogPanelScrollRegion>
  )

  const usesDockedScrollBody = stickyChrome && !externalFooter && !documentScroll

  const footerRegion = !externalFooter ? (
    <TabbedFormFooterRegion
      hasFooterRegion={Boolean(formError || resolvedFooter)}
      stickyChrome={stickyChrome}
      stickyActionsBarClassName={stickyActionsBarClassName}
      actionsBarPlacement={usesDockedScrollBody ? 'docked' : 'sticky'}
      formError={formError}
      validationSummary={validationSummary}
      resolvedFooter={resolvedFooter}
    />
  ) : null

  const scrollableBody = (
    <>
      {scrollBodyClassName && !usesDockedScrollBody ? (
        <FormScrollBodyTopInset className={scrollBodyClassName} />
      ) : null}
      <FormRhythmStack>
        {resolvedHeader}
        {contentWrapper ? contentWrapper(panels) : panels}
      </FormRhythmStack>
    </>
  )

  const dockedShellClass = usesDockedScrollBody
    ? formStickyScrollShellWithDockedFooterClasses
    : undefined

  const formColumnContent = usesDockedScrollBody ? (
    <>
      <FormStickyScrollBody scrollBodyClassName={scrollBodyClassName} boundedScroll>
        {scrollableBody}
      </FormStickyScrollBody>
      {footerRegion}
    </>
  ) : (
    <>
      {scrollableBody}
      {footerRegion}
    </>
  )

  const formColumnWrapperClasses = cn(
    aside && !externalFooter ? 'ui-tabbed-form__body' : null,
    dockedShellClass,
  )

  const formColumn = formColumnWrapperClasses ? (
    <div className={formColumnWrapperClasses}>{formColumnContent}</div>
  ) : (
    formColumnContent
  )

  const defaultLayout =
    aside && !externalFooter ? (
      <div className="ui-tabbed-form">
        {formColumn}
        <div className="ui-tabbed-form__aside">{aside}</div>
      </div>
    ) : (
      formColumn
    )

  return (
    <TabbedFormChromeContext.Provider value={tabbedChrome}>
      <SchemaFormShell
        form={form}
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
        producerBoundary={producerBoundary}
        onInvalidSubmit={handleInvalidSubmit}
        onSubmit={onSubmit}
        externalFooter={externalFooter}
        externalFooterContent={externalFooterContent}
        className={cn(
          externalFooter && 'flex min-h-0 flex-1 flex-col',
          usesDockedScrollBody && 'flex min-h-0 flex-1 flex-col',
          resolveTabbedFormShellClassName(className, stickyChrome, externalFooter),
        )}
      >
        {valueSyncs && valueSyncs.length > 0 ? (
          <FormValueSyncEffects valueSyncs={valueSyncs} />
        ) : null}
        {externalFooter
          ? contentWrapper
            ? contentWrapper(externalFooterBody)
            : externalFooterBody
          : defaultLayout}
      </SchemaFormShell>
    </TabbedFormChromeContext.Provider>
  )
}
