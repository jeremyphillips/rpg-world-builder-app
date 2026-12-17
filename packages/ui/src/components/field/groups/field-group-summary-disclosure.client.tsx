'use client'

import * as React from 'react'
import type { Control, FieldValues } from 'react-hook-form'
import { useFormBodyUnsaved } from '../../../form/session/form-session-baseline.client'

import {
  readGroupCollapseOpen,
  writeGroupCollapseOpen,
} from '../../../form/config/group-collapse-storage.lib'
import { accordionContentVariants } from '../../accordion/accordion.variants'
import { Button } from '../../button/button.client'
import { Collapsible, CollapsibleContent } from '../../collapsible/collapsible.client'
import { FieldChromeShell } from '../anatomy/field-chrome-shell'
import type { FieldChrome } from '../anatomy/field-chrome.variants'
import type { FieldSize } from '../anatomy/field.client'
import type { FieldGroupSummary, FieldGroupSummaryDisclosure } from './field-group-disclosure.types'
import { FieldGroupSummaryDisclosureCollapsed } from './field-group-summary-disclosure-collapsed.client'
import { FieldGroupSummaryDisclosureExpandedHeader } from './field-group-summary-disclosure-expanded-header.client'
import {
  fieldGroupSummaryDisclosureFooterClasses,
  fieldGroupSummaryDisclosureShellClasses,
  resolveFieldGroupSummaryDisclosurePanelClasses,
} from './field-group-summary-disclosure.variants'
import {
  DEFAULT_SUMMARY_CLOSE_LABEL,
  DEFAULT_SUMMARY_OPEN_LABEL,
  DEFAULT_SUMMARY_UNSAVED_SUFFIX,
  useSummaryDisclosureWatchedValues,
} from './field-group-summary-watch.lib'
import { fieldStackRhythmVariants, type FieldRhythm } from '../anatomy/field.variants'
import { cn } from '../../../lib/utils'

function useSummaryDisclosureOpenState(options: {
  collapseKey: string
  defaultOpen: boolean
  uiStateKey?: string
}): [boolean, (open: boolean) => void] {
  const [open, setOpen] = React.useState(() => {
    if (options.uiStateKey) {
      const stored = readGroupCollapseOpen(options.uiStateKey, options.collapseKey)
      if (stored !== undefined) return stored
    }
    return options.defaultOpen
  })

  const onOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen(next)
      if (options.uiStateKey) {
        writeGroupCollapseOpen(options.uiStateKey, options.collapseKey, next)
      }
    },
    [options.collapseKey, options.uiStateKey],
  )

  return [open, onOpenChange]
}

export type FieldGroupSummaryDisclosureProps<TFieldValues extends FieldValues = FieldValues> = {
  legend: string
  panelId: string
  legendId: string
  size?: FieldSize
  rhythm?: FieldRhythm
  chromeBodyClassName?: string
  fieldChrome?: FieldChrome
  disclosure: FieldGroupSummaryDisclosure
  uiStateKey?: string
  collapseKey: string
  control: Control<TFieldValues>
  namePrefix?: string
  children: React.ReactNode
}

function FieldGroupSummaryDisclosureHeader({
  open,
  legend,
  legendId,
  panelId,
  size,
  openLabel,
  unsavedSuffix,
  showDirtySuffix,
  disabled,
  summary,
  onOpenChange,
}: {
  open: boolean
  legend: string
  legendId: string
  panelId: string
  size: FieldSize
  openLabel: React.ReactNode
  unsavedSuffix: string
  showDirtySuffix: boolean
  disabled: boolean
  summary: FieldGroupSummary
  onOpenChange: (open: boolean) => void
}) {
  if (open) {
    return (
      <FieldGroupSummaryDisclosureExpandedHeader legend={legend} legendId={legendId} size={size} />
    )
  }

  return (
    <FieldGroupSummaryDisclosureCollapsed
      legend={legend}
      legendId={legendId}
      panelId={panelId}
      size={size}
      summary={summary}
      openLabel={openLabel}
      unsavedSuffix={unsavedSuffix}
      showDirtySuffix={showDirtySuffix}
      disabled={disabled}
      onOpen={() => onOpenChange(true)}
    />
  )
}

function FieldGroupSummaryDisclosurePanel({
  size,
  rhythm,
  chromeBodyClassName,
  fieldChrome,
  closeLabel,
  disabled,
  panelId,
  children,
  onClose,
}: {
  size: FieldSize
  rhythm: FieldRhythm
  chromeBodyClassName?: string
  fieldChrome?: FieldChrome
  closeLabel: string
  disabled: boolean
  panelId: string
  children: React.ReactNode
  onClose: () => void
}) {
  const footer = (
    <div className={fieldGroupSummaryDisclosureFooterClasses}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded
        aria-controls={panelId}
        disabled={disabled}
        onClick={onClose}
      >
        {closeLabel}
      </Button>
    </div>
  )

  const body = (
    <>
      {children}
      {footer}
    </>
  )

  if (chromeBodyClassName) {
    return (
      <div className={cn(chromeBodyClassName, fieldStackRhythmVariants({ rhythm }))}>{body}</div>
    )
  }

  return (
    <FieldChromeShell
      chrome={fieldChrome}
      size={size}
      className={fieldStackRhythmVariants({ rhythm })}
    >
      {body}
    </FieldChromeShell>
  )
}

/** Collapsed summary + Change / expanded Done chrome for settings-style field groups. */
export function FieldGroupSummaryDisclosure<TFieldValues extends FieldValues = FieldValues>({
  legend,
  panelId,
  legendId,
  size = 'md',
  rhythm = 'compact',
  chromeBodyClassName,
  fieldChrome,
  disclosure,
  uiStateKey,
  collapseKey,
  control,
  namePrefix,
  children,
}: FieldGroupSummaryDisclosureProps<TFieldValues>) {
  const watchedValues = useSummaryDisclosureWatchedValues(
    control,
    disclosure.summaryDependsOn,
    namePrefix,
  )
  const isDirty = useFormBodyUnsaved({ control })
  const [open, onOpenChange] = useSummaryDisclosureOpenState({
    collapseKey,
    defaultOpen: disclosure.defaultOpen ?? false,
    uiStateKey,
  })

  const summary = React.useMemo(
    () => disclosure.resolveSummary(watchedValues),
    [disclosure, watchedValues],
  )

  const openLabel = disclosure.openLabel ?? DEFAULT_SUMMARY_OPEN_LABEL
  const closeLabel = disclosure.closeLabel ?? DEFAULT_SUMMARY_CLOSE_LABEL
  const unsavedSuffix = disclosure.unsavedSuffix ?? DEFAULT_SUMMARY_UNSAVED_SUFFIX
  const showDirtySuffix = Boolean(disclosure.showDirtySuffix && isDirty)
  const disabled = disclosure.disabled ?? false
  const panelClasses = open
    ? resolveFieldGroupSummaryDisclosurePanelClasses(disclosure.panelDivider ?? true)
    : undefined

  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className={fieldGroupSummaryDisclosureShellClasses}
    >
      <FieldGroupSummaryDisclosureHeader
        open={open}
        legend={legend}
        legendId={legendId}
        panelId={panelId}
        size={size}
        openLabel={openLabel}
        unsavedSuffix={unsavedSuffix}
        showDirtySuffix={showDirtySuffix}
        disabled={disabled}
        summary={summary}
        onOpenChange={onOpenChange}
      />

      <CollapsibleContent forceMount className={accordionContentVariants}>
        <div id={panelId} hidden={!open} className={panelClasses}>
          <FieldGroupSummaryDisclosurePanel
            size={size}
            rhythm={rhythm}
            chromeBodyClassName={chromeBodyClassName}
            fieldChrome={fieldChrome}
            closeLabel={closeLabel}
            disabled={disabled}
            panelId={panelId}
            onClose={() => onOpenChange(false)}
          >
            {children}
          </FieldGroupSummaryDisclosurePanel>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
