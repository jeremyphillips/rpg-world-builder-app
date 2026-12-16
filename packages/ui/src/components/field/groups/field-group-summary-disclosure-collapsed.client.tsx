import type { ReactNode } from 'react'

import type { FieldSize } from '../anatomy/field.client'
import type { FieldGroupSummary } from './field-group-disclosure.types'
import { FieldGroupSummaryTrigger } from './field-group-summary-trigger.client'
import { FieldLabelLine } from '../anatomy/field-label-content'
import { fieldPresentationSizeProps } from '../anatomy/field-presentation.lib'
import { fieldLabelVariants } from '../anatomy/field.variants'

export type FieldGroupSummaryDisclosureCollapsedProps = {
  legend: string
  legendId: string
  panelId: string
  size: FieldSize
  summary: FieldGroupSummary
  openLabel: ReactNode
  unsavedSuffix: string
  showDirtySuffix: boolean
  disabled: boolean
  onOpen: () => void
}

export function FieldGroupSummaryDisclosureCollapsed({
  legend,
  legendId,
  panelId,
  size,
  summary,
  openLabel,
  unsavedSuffix,
  showDirtySuffix,
  disabled,
  onOpen,
}: FieldGroupSummaryDisclosureCollapsedProps) {
  return (
    <>
      <FieldLabelLine label={legend}>
        <span
          id={legendId}
          {...fieldPresentationSizeProps(size)}
          className={fieldLabelVariants({ copy: true })}
        >
          {legend}
        </span>
      </FieldLabelLine>
      <FieldGroupSummaryTrigger
        size={size}
        summary={summary}
        openLabel={openLabel}
        unsavedSuffix={unsavedSuffix}
        showDirtySuffix={showDirtySuffix}
        disabled={disabled}
        panelId={panelId}
        expanded={false}
        onOpen={onOpen}
      />
    </>
  )
}
