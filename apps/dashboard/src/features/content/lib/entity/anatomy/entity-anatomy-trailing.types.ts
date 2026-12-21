import type { ReactElement } from 'react'

import type { ActionIconVerb, CatalogPickerRowActionTooltip } from '@rpg/ui'

/** Labeled commit control (Add, Select, Edit) — aligns with the heading band. */
export type EntityAnatomyTrailingAction = {
  kind: 'action'
  label: string
  onClick: () => void
  /** Muted text rendered before the control in the same cell. */
  meta?: string
  ariaLabel?: string
  variant?: 'outline' | 'ghost' | 'secondary'
  /** Registry glyph rendered by the host. No size. */
  action?: ActionIconVerb
  disabled?: boolean
  /** Picker plus/minus. Host renders CatalogPickerRowAction. No size. */
  intent?: 'add' | 'remove'
  pendingLabel?: string
  loading?: boolean
  failed?: boolean
  entityKey?: string
  tooltip?: CatalogPickerRowActionTooltip
  /** Icon control beside the label (overflow). Not a second labeled button. */
  utility?: ReactElement
}

/** Ghost icon utility or utility cluster (remove, overflow, stepper) — centers on the row. */
export type EntityAnatomyTrailingUtility = {
  kind: 'utility'
  content: ReactElement
  /** Muted text rendered before the control in the same cell. */
  meta?: string
}

export type EntityAnatomyTrailingIndicator =
  | { kind: 'indicator'; variant: 'chevron'; meta?: string }
  | {
      kind: 'indicator'
      variant: 'quantity'
      quantity: number
      /** `compact` is `×N`, `label` is `Qty N` (both hidden at 1). `additional` is `+N`, including `+1`. */
      format?: 'compact' | 'label' | 'additional'
      /** Muted text rendered before the quantity label in the same cell. */
      meta?: string
    }
  | { kind: 'indicator'; variant: 'label'; label: string }

export type EntityAnatomyTrailingSecondary =
  | { kind: 'price'; label: string }
  | { kind: 'quantity'; quantity: number }
  | { kind: 'grantPreview'; label: string }

export type EntityAnatomyTrailingGroup = {
  kind: 'group'
  primary: ReactElement
  secondary?: EntityAnatomyTrailingSecondary
}

export type EntityAnatomyTrailing =
  | EntityAnatomyTrailingAction
  | EntityAnatomyTrailingUtility
  | EntityAnatomyTrailingIndicator
  | EntityAnatomyTrailingGroup
