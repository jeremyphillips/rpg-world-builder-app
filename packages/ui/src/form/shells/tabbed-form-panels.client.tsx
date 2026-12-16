'use client'

import * as React from 'react'

import { cn } from '../../lib/utils'
import { fieldStackRhythmVariants } from '../../components/field/anatomy/field.variants'
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../components/choice/segmented-control.client'
import { FormItems } from '../containers/form-items.client'
import { ArrayItemPresentationContext } from '../context/array-item-presentation.context'
import {
  FormRhythmStack,
  useFieldPresentationSize,
  useFormSectionRhythm,
} from '../context/form-section.context'
import { useTabbedFormTabValidationState } from '../hooks/use-tabbed-form-tab-validation-state.client'
import { getTabPanelElementId, getTabPanelIdPrefix } from './tabbed-form-id.lib'
import { TabbedFormTabIssueBadge } from './tabbed-form-tab-issue-badge.client'
import type { TabbedFormTab } from './tabbed-form-panels.lib'

export type { TabbedFormTab }

/** Accessible name for the TabbedForm section control. */
export const TABBED_FORM_SECTIONS_ARIA_LABEL = 'Form sections'

interface TabbedFormPanelsProps {
  tabs: TabbedFormTab[]
  formId: string
  activeTabId: string
  onActiveTabChange: (tabId: string) => void
  stickyChrome: boolean
  stickyTabsClassName?: string
  /** Trailing control on the sticky tab row (hidden by the consumer below `xl` as needed). */
  tabRowTrailing?: React.ReactNode
}

function TabbedFormTabPanel({
  tab,
  formId,
  panelClassName,
  activeTabId,
}: {
  tab: TabbedFormTab
  formId: string
  panelClassName: string
  activeTabId: string
}) {
  const isActive = activeTabId === tab.id

  return (
    <div
      role="region"
      id={getTabPanelElementId(formId, tab.id)}
      aria-label={tab.label}
      data-tab-panel={tab.id}
      data-state={isActive ? 'active' : 'inactive'}
      className={cn(!isActive && 'hidden')}
    >
      <ArrayItemPresentationContext.Provider
        value={{ suppressFieldErrorText: !isActive, rowSummaryId: undefined }}
      >
        <div className={panelClassName}>
          {tab.header}
          {tab.fields.length > 0 ? (
            <FormItems items={tab.fields} idPrefix={getTabPanelIdPrefix(formId, tab.id)} />
          ) : null}
        </div>
      </ArrayItemPresentationContext.Provider>
    </div>
  )
}

function buildTabbedFormSectionOptions(
  tabs: TabbedFormTab[],
  formId: string,
  issueCountForTab: (tabId: string) => number,
): SegmentedControlOption<string>[] {
  return tabs.map((tab) => ({
    value: tab.id,
    label: tab.label,
    leadingIcon: tab.leadingIcon,
    trailing: <TabbedFormTabIssueBadge count={issueCountForTab(tab.id)} />,
    buttonProps: {
      'data-tab-trigger': tab.id,
      'aria-controls': getTabPanelElementId(formId, tab.id),
    },
  }))
}

export function TabbedFormPanels({
  tabs,
  formId,
  activeTabId,
  onActiveTabChange,
  stickyChrome,
  stickyTabsClassName,
  tabRowTrailing,
}: TabbedFormPanelsProps) {
  const rhythm = useFormSectionRhythm()
  const presentationSize = useFieldPresentationSize()
  const sectionControlSize = presentationSize === 'sm' ? 'sm' : 'default'
  const { tabStates } = useTabbedFormTabValidationState(tabs)
  const tabStateById = React.useMemo(
    () => new Map(tabStates.map((state) => [state.tabId, state])),
    [tabStates],
  )
  const sectionOptions = React.useMemo(
    () =>
      buildTabbedFormSectionOptions(tabs, formId, (tabId) => tabStateById.get(tabId)?.count ?? 0),
    [formId, tabStateById, tabs],
  )
  const panelClassName = fieldStackRhythmVariants({ rhythm })
  const sectionControl = (
    <SegmentedControl
      value={activeTabId}
      options={sectionOptions}
      onValueChange={onActiveTabChange}
      fullWidth
      size={sectionControlSize}
      aria-label={TABBED_FORM_SECTIONS_ARIA_LABEL}
    />
  )

  return (
    <>
      <div
        className={cn(
          tabRowTrailing ? 'flex items-center gap-2' : 'min-w-0 overflow-x-auto',
          stickyChrome ? 'ui-form-sticky-tabs' : undefined,
          stickyTabsClassName,
        )}
      >
        {tabRowTrailing ? (
          <>
            <div className="min-w-0 flex-1 overflow-x-auto">{sectionControl}</div>
            {tabRowTrailing}
          </>
        ) : (
          sectionControl
        )}
      </div>
      <FormRhythmStack>
        {tabs.map((tab) => (
          <TabbedFormTabPanel
            key={tab.id}
            tab={tab}
            formId={formId}
            panelClassName={panelClassName}
            activeTabId={activeTabId}
          />
        ))}
      </FormRhythmStack>
    </>
  )
}

export function resolveTabbedFormShellClassName(
  className: string | undefined,
  stickyChrome: boolean,
  externalFooter?: boolean,
): string | undefined {
  return cn(externalFooter ? undefined : stickyChrome ? undefined : 'space-y-6', className)
}
