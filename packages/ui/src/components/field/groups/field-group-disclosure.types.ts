import type { ReactNode } from 'react'

import type { ModalSize } from '../../dialog/modal/modal.variants'
import type { ChromeConfig } from '../../visual-vocabulary/visual-vocabulary.types'

export type {
  ChromeBorderAccent,
  ChromeConfig,
  ChromeVariant,
  ContentTone,
  SemanticTone,
  SurfaceConfig,
  SurfaceElevation,
  SupportedSemanticChrome,
  VisualEmphasis,
} from '../../visual-vocabulary/visual-vocabulary.types'

export type FieldGroupSummaryStatusTone = 'neutral' | 'success' | 'warning'

export type FieldGroupSummaryStatus = {
  label: string
  tone?: FieldGroupSummaryStatusTone
  /** Leading indicator on the status line */
  indicator?: 'dot' | 'inactive'
}

export type FieldGroupSummary = {
  /** Plain-text fallback for consumers that don't use structured status rows */
  primary?: string
  secondary?: string
  /** Supporting detail on the status line (e.g. "DM only") — muted, not disabled-looking */
  detail?: string
  status?: FieldGroupSummaryStatus
  /** Collapsed container treatment — read by disclosure wrapper only */
  chrome?: ChromeConfig
}

/** Legend-triggered collapse — fields stay registered when collapsed. */
export interface FieldGroupLegendDisclosure {
  variant: 'legend'
  defaultOpen?: boolean
  /** Stable key for uiStateKey persistence; falls back to group `id` or legend slug. */
  collapseKey?: string
  /**
   * When false, open state is not read from or written to `uiStateKey` storage —
   * each mount uses `defaultOpen` only. Default `true`.
   */
  persistOpen?: boolean
}

/** Collapsed summary + expanded in-place editor for settings-style groups. Requires `FormProvider`. */
export interface FieldGroupSummaryDisclosure {
  variant: 'inline'
  defaultOpen?: boolean
  /** Stable key for uiStateKey persistence; falls back to group `id` or legend slug. */
  collapseKey?: string
  openLabel?: ReactNode
  closeLabel?: string
  unsavedSuffix?: string
  /** Appends `unsavedSuffix` while the surrounding form is dirty. Requires `FormProvider`. */
  showDirtySuffix?: boolean
  /** Disables disclosure actions while a save/preflight is in flight. */
  disabled?: boolean
  /**
   * Renders a top divider above the expanded field stack. Defaults to `true`.
   * Set `false` to omit the border only — panel top padding is unchanged.
   */
  panelDivider?: boolean
  resolveSummary: (values: Record<string, unknown>) => FieldGroupSummary
  /** Root-relative paths watched for summary resolution — omit to watch all values. */
  summaryDependsOn?: readonly string[]
}

export type FieldGroupDialogCommitMode = 'live' | 'staged'

/** Collapsed faux-input summary that opens the editor in a modal. Requires `FormProvider`. */
export interface FieldGroupDialogDisclosure {
  variant: 'dialog'
  openLabel?: ReactNode
  /**
   * `live` (default): fields bind to the parent form; footer dismiss only.
   * `staged`: isolated draft per open; Cancel discards; Apply commits to `namePrefix`.
   */
  commitMode?: FieldGroupDialogCommitMode
  /** Footer dismiss action — edits apply live, so this only closes the modal. */
  closeLabel?: string
  /** Staged mode cancel action label. Defaults to `Cancel`. */
  cancelLabel?: string
  /** Staged mode primary action label. Defaults to `Apply`. */
  applyLabel?: string
  disabled?: boolean
  unsavedSuffix?: string
  showDirtySuffix?: boolean
  /** Label-level info tooltip beside the section legend. */
  info?: ReactNode
  dialogHeadline?: string
  dialogDescription?: string
  dialogSize?: ModalSize
  resolveSummary: (values: Record<string, unknown>) => FieldGroupSummary
  summaryDependsOn?: readonly string[]
}

export type FieldGroupDisclosure =
  | FieldGroupLegendDisclosure
  | FieldGroupSummaryDisclosure
  | FieldGroupDialogDisclosure

export function isLegendDisclosure(
  disclosure: FieldGroupDisclosure,
): disclosure is FieldGroupLegendDisclosure {
  return disclosure.variant === 'legend'
}

export function isInlineDisclosure(
  disclosure: FieldGroupDisclosure,
): disclosure is FieldGroupSummaryDisclosure {
  return disclosure.variant === 'inline'
}

export function isDialogDisclosure(
  disclosure: FieldGroupDisclosure,
): disclosure is FieldGroupDialogDisclosure {
  return disclosure.variant === 'dialog'
}

/** Default open state when `defaultOpen` is omitted — legend groups open, inline/dialog closed. */
export function resolveDisclosureDefaultOpen(
  disclosure: FieldGroupDisclosure | undefined,
): boolean {
  if (!disclosure) return true
  if ('defaultOpen' in disclosure && disclosure.defaultOpen !== undefined) {
    return disclosure.defaultOpen
  }
  return disclosure.variant === 'legend'
}
