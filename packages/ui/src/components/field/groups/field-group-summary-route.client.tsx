import type { Control, FieldValues } from 'react-hook-form'

import type { FieldSize } from '../anatomy/field.client'
import type { FieldChrome } from '../anatomy/field-chrome.variants'
import type { FieldGroupChromeClassNames } from './field-group-chrome.variants'
import type { FieldGroupSummaryDisclosure } from './field-group-disclosure.types'
import { validateSummaryDisclosureRequirements } from './field-group-collapse.lib'
import { SummaryDisclosureFieldGroupShell } from './field-group-summary-disclosure-shell.client'
import type { FieldRhythm } from '../anatomy/field.variants'

export type FieldGroupSummaryRouteProps = {
  id?: string
  legend?: string
  presentationSize: FieldSize
  rhythm: FieldRhythm
  className?: string
  uiStateKey?: string
  collapseKey: string
  chromeClasses: FieldGroupChromeClassNames
  fieldChrome?: FieldChrome
  disclosure: FieldGroupSummaryDisclosure
  formControl?: Control<FieldValues>
  namePrefix?: string
  children: React.ReactNode
}

/** Renders summary-disclosure groups after validating legend + form control. */
export function FieldGroupSummaryRoute({
  id,
  legend,
  presentationSize,
  rhythm,
  className,
  uiStateKey,
  collapseKey,
  chromeClasses,
  fieldChrome,
  disclosure,
  formControl,
  namePrefix,
  children,
}: FieldGroupSummaryRouteProps) {
  const { legend: resolvedLegend, formControl: resolvedFormControl } =
    validateSummaryDisclosureRequirements(legend, formControl)

  return (
    <SummaryDisclosureFieldGroupShell
      id={id}
      legend={resolvedLegend}
      size={presentationSize}
      rhythm={rhythm}
      className={className}
      uiStateKey={uiStateKey}
      collapseKey={collapseKey}
      chromeClasses={chromeClasses}
      fieldChrome={fieldChrome}
      disclosure={disclosure}
      formControl={resolvedFormControl}
      namePrefix={namePrefix}
    >
      {children}
    </SummaryDisclosureFieldGroupShell>
  )
}
