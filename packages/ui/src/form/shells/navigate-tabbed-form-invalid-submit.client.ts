'use client'

import { flushSync } from 'react-dom'
import type { FieldErrors, FieldValues, UseFormReturn } from 'react-hook-form'

import { performInvalidSubmitFocus } from '../config/navigate-invalid-submit-focus.lib'
import { navigateInvalidSubmit } from '../config/navigate-invalid-submit.client'
import {
  beginInvalidSubmitFocusRequest,
  isInvalidSubmitFocusRequestCurrent,
} from '../config/invalid-submit-focus-generation.lib'
import { findArraySectionForIssue } from '../errors/group-form-issues'
import type { FormIssue } from '../errors/form-issue.types'
import {
  resolveInvalidSubmitTabId,
  resolveTabValidationState,
} from '../errors/resolve-tab-validation-state'
import { paintFormIssuesOnRhf } from '../errors/paint-form-issues-on-rhf.lib'
import {
  prepareFormIssues,
  resolveValidationExpandKeys,
  type InvalidSubmitNavigation,
} from '../errors/resolve-invalid-submit-navigation'
import { collectArraySections } from '../errors/resolve-field-order'
import { resolveIssueFocusControlId } from '../errors/resolve-issue-focus-target'
import type { FormItem } from '../field-config'
import type { FormUiContextValue } from '../context/form-ui.context'
import type { TabbedFormTab } from './tabbed-form-panels.lib'
import { getTabPanelIdPrefix } from './tabbed-form-id.lib'

function getItemValuesFromForm<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
) {
  return (fullName: string, index: number) => {
    const value = form.getValues(`${fullName}.${index}` as never)
    return typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : undefined
  }
}

function buildNavigationForIssue<TFieldValues extends FieldValues>(
  issue: FormIssue,
  fields: FormItem[],
  form: UseFormReturn<TFieldValues>,
  idPrefix: string,
): InvalidSubmitNavigation {
  const sections = collectArraySections(fields)
  const getItemValues = getItemValuesFromForm(form)
  const expandKeys = resolveValidationExpandKeys(issue, sections, getItemValues)
  const focusSection = findArraySectionForIssue(issue, sections)
  const focusControlId = resolveIssueFocusControlId(
    issue,
    idPrefix,
    focusSection?.config.arrayPattern,
  )

  return { firstIssue: issue, expandKeys, focusControlId }
}

function focusTabbedFormNavigation(
  navigation: InvalidSubmitNavigation,
  tabId: string,
  idPrefix: string,
  ui: Pick<FormUiContextValue, 'addValidationSessionExpandKeys'>,
): void {
  ui.addValidationSessionExpandKeys(navigation.expandKeys)

  const generation = beginInvalidSubmitFocusRequest()
  const focus = () => {
    if (!isInvalidSubmitFocusRequestCurrent(generation)) return
    performInvalidSubmitFocus(navigation, idPrefix, {
      tabPanelSelector: `[data-tab-panel="${tabId}"]`,
      tabTriggerSelector: `[data-tab-trigger="${tabId}"]`,
    })
  }

  window.requestAnimationFrame(() => {
    if (!isInvalidSubmitFocusRequestCurrent(generation)) return
    window.requestAnimationFrame(focus)
  })
}

/** Switches to a tab and focuses its first invalid control (summary Review actions). */
export function navigateTabbedFormToTabIssue<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields: FormItem[],
  formId: string,
  tabs: TabbedFormTab[],
  ui: Pick<FormUiContextValue, 'addValidationSessionExpandKeys'>,
  tabId: string,
  setActiveTabId: (tabId: string) => void,
  errors: FieldErrors<TFieldValues> = form.formState.errors,
  canonicalIssues?: readonly FormIssue[],
): void {
  const issues = canonicalIssues ?? prepareFormIssues(errors, fields)
  const tabState = resolveTabValidationState(issues, tabs, fields).find(
    (state) => state.tabId === tabId,
  )
  const firstIssue = tabState?.issues[0]
  if (!firstIssue) return

  const idPrefix = getTabPanelIdPrefix(formId, tabId)
  flushSync(() => setActiveTabId(tabId))
  focusTabbedFormNavigation(
    buildNavigationForIssue(firstIssue, fields, form, idPrefix),
    tabId,
    idPrefix,
    ui,
  )
}

export function navigateTabbedFormInvalidSubmit<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields: FormItem[],
  formId: string,
  tabs: TabbedFormTab[],
  ui: Pick<
    FormUiContextValue,
    | 'markSubmitAttempted'
    | 'markPublishAttempted'
    | 'publishPresentationEnabled'
    | 'addValidationSessionExpandKeys'
  > & {
    recordInvalidSubmitCanonicalIssues?: (issues: readonly FormIssue[]) => void
  },
  errors: FieldErrors<TFieldValues>,
  setActiveTabId: (tabId: string) => void,
  activeTabId?: string,
  canonicalIssues?: readonly FormIssue[],
): void {
  const issues =
    canonicalIssues ??
    prepareFormIssues(errors, fields, form.getValues() as Record<string, unknown>)
  ui.recordInvalidSubmitCanonicalIssues?.(issues)
  ui.markSubmitAttempted()
  if (ui.publishPresentationEnabled) {
    ui.markPublishAttempted()
  }
  if (ui.publishPresentationEnabled && issues.length > 0) {
    paintFormIssuesOnRhf(form, issues)
  }
  const tabId = resolveInvalidSubmitTabId(issues, tabs, fields, activeTabId)

  if (!tabId) {
    navigateInvalidSubmit(form, fields, formId, ui, errors, { idPrefix: formId })
    return
  }

  const tabState = resolveTabValidationState(issues, tabs, fields).find(
    (state) => state.tabId === tabId,
  )
  const firstIssue = tabState?.issues[0]
  if (!firstIssue) return

  const idPrefix = getTabPanelIdPrefix(formId, tabId)
  if (tabId !== activeTabId) {
    flushSync(() => setActiveTabId(tabId))
  }
  focusTabbedFormNavigation(
    buildNavigationForIssue(firstIssue, fields, form, idPrefix),
    tabId,
    idPrefix,
    ui,
  )
}
