import { cva } from 'class-variance-authority'

import { cn } from '../../../lib/utils'

/** Summary disclosure legend — inherits `--field-present-summary-size` from the presentation host. */
export const fieldGroupSummaryDisclosureLegendVariants = cva('ui-field-summary')

/** Collapsed legend + summary trigger stack inside inline disclosure groups. */
export const fieldGroupSummaryDisclosureShellClasses = 'flex min-w-0 flex-col gap-1'

/** Status row container — indicator, label, and detail at field summary scale. */
export const fieldGroupSummaryStatusLineVariants = cva(
  'ui-field-summary flex min-w-0 items-center gap-1.5',
)

/** Primary summary line when no structured status row is present. */
export const fieldGroupSummaryPrimaryVariants = cva('ui-field-summary')

/** Expanded field stack top divider when `panelDivider` is enabled (default). */
export const fieldGroupSummaryDisclosurePanelDividerClasses = 'ui-field-group-summary__divider'

/** Spacing between expanded header and field stack. */
export const fieldGroupSummaryDisclosurePanelPaddingClasses = 'pt-3'

/** Expanded field stack below the disclosure header divider (divider + padding). */
export const fieldGroupSummaryDisclosurePanelClasses = cn(
  fieldGroupSummaryDisclosurePanelDividerClasses,
  fieldGroupSummaryDisclosurePanelPaddingClasses,
)

export function resolveFieldGroupSummaryDisclosurePanelClasses(panelDivider = true): string {
  return cn(
    panelDivider && fieldGroupSummaryDisclosurePanelDividerClasses,
    fieldGroupSummaryDisclosurePanelPaddingClasses,
  )
}

/** Right-aligned outline Done control at the bottom of the expanded panel. */
export const fieldGroupSummaryDisclosureFooterClasses = 'flex justify-end pt-3'
