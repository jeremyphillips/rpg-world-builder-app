import { cn } from '../../../lib/utils'

/** Collapsed legend + summary trigger stack inside inline disclosure groups. */
export const fieldGroupSummaryDisclosureShellClasses = 'flex min-w-0 flex-col gap-1'

/** Status row container — indicator, label, and detail at field summary scale. */
export const fieldGroupSummaryStatusLineClasses =
  'ui-field-summary flex min-w-0 items-center gap-1.5'

/** Spacing between expanded header and field stack. */
export const fieldGroupSummaryDisclosurePanelPaddingClasses = 'pt-3'

/** Expanded field stack below the disclosure header divider (divider + padding). */
export const fieldGroupSummaryDisclosurePanelClasses = cn(
  'ui-field-group-summary__divider',
  fieldGroupSummaryDisclosurePanelPaddingClasses,
)

export function resolveFieldGroupSummaryDisclosurePanelClasses(panelDivider = true): string {
  return cn(
    panelDivider && 'ui-field-group-summary__divider',
    fieldGroupSummaryDisclosurePanelPaddingClasses,
  )
}

/** Right-aligned outline Done control at the bottom of the expanded panel. */
export const fieldGroupSummaryDisclosureFooterClasses = 'flex justify-end pt-3'
