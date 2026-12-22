import type { ReactNode } from 'react'

import type { FieldNoun } from '@rpg/contracts'

import type { FieldSize } from '../../components/field/anatomy/field.client'
import type { FieldChrome } from '../../components/field/anatomy/field-chrome.variants'
import type { FieldWidth } from '../../components/field/anatomy/field-control.variants'
import type {
  FieldHintPosition,
  FieldSeparator,
} from '../../components/field/anatomy/field.variants'
import type { FieldLabelVisibility } from '../form-heading.lib'

import type {
  FieldInteractivity,
  FieldPresentationConfig,
  FieldVisibility,
} from './field-visibility'
import type { FieldDynamicHint } from './field-dynamic.types'

export type { FieldReadOnlyContext, FieldPresentationConfig } from './field-visibility'

export type FormNavigationAnchor = {
  id: string
  /** Concise sidebar label; form heading/label remains authoritative for the form surface. */
  label?: string
}
export type FieldType =
  | 'text'
  | 'textSuggestions'
  | 'number'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'radioCard'
  | 'segmentedControl'
  | 'checkbox'
  | 'boolean'
  | 'switch'
  | 'json'
  | 'richtext'
  | 'markdown'
  | 'file'
  | 'chips'
  | 'combobox'
  | 'editableGrid'
  | 'diceFormula'
  | 'inputSelect'
  | 'inputUnit'
  | 'chooseFromChips'
  | 'inlineChooseCount'
  | 'inlineSentence'
  | 'joinedPair'
  | 'levelRange'
  | 'rollValue'
/** Decorative mark rendered inside the hint element so `aria-describedby` still points at it. */
export type FieldHintIcon = 'info'

/** Static and dynamic hint configuration on leaf fields. */
export interface FieldHintConfig {
  text?: string
  position?: FieldHintPosition
  /** Info icon inside the hint. Shown only while hint text is present. */
  icon?: FieldHintIcon
  resolve?: FieldDynamicHint
}

/** One label/value row in derived field metadata (informational, not authored). */
export interface FieldDerivedMetaRow {
  /** Omit or leave empty for a single value line (no label column). */
  label?: string
  value: string
}

/** Resolved derived metadata below the control — display-only, never serialized. */
export interface FieldDerivedMeta {
  rows: readonly FieldDerivedMetaRow[]
}

/**
 * Dynamic metadata projected from watched form values (e.g. archetype typical uses).
 * Informational only — must not participate in values, dirty state, validation, or serialization.
 */
export interface FieldDerivedMetaConfig {
  /** When true, reserve one metadata line to prevent empty → populated layout shift. */
  reserveSpace?: boolean
  dependsOn: readonly string[]
  metaWhen: (values: Record<string, unknown>) => FieldDerivedMeta | undefined
}

/**
 * Writes a sibling field in the same turn as this control's value change — not on mount.
 * Paths are relative to the enclosing `namePrefix`, matching leaf field `name` paths.
 */
export interface FieldAssignOnValueChange {
  siblingName: string
  whenValue: unknown
  assignValue: unknown
  /** When true, skip the write when the sibling is already a boolean. */
  skipWhenSiblingIsBoolean?: boolean
  /** Clears sibling paths (relative to `namePrefix`) when the control value matches each rule. */
  clearSiblingNamesWhen?: ReadonlyArray<{
    whenValue: unknown
    names: readonly string[]
  }>
}

export type FormValueSyncApplyResult =
  | Partial<Record<string, unknown>>
  | {
      patch?: Partial<Record<string, unknown>>
      clearPaths?: readonly string[]
    }

function isFormValueSyncPatchResult(
  result: FormValueSyncApplyResult,
): result is { patch?: Partial<Record<string, unknown>>; clearPaths?: readonly string[] } {
  return (
    typeof result === 'object' &&
    result !== null &&
    !Array.isArray(result) &&
    ('patch' in result || 'clearPaths' in result)
  )
}

/** Splits a value-sync apply result into a leaf patch and explicit unregister paths. */
export function resolveFormValueSyncApplyResult(result: FormValueSyncApplyResult): {
  patch: Partial<Record<string, unknown>>
  clearPaths: readonly string[]
} {
  if (isFormValueSyncPatchResult(result)) {
    return { patch: result.patch ?? {}, clearPaths: result.clearPaths ?? [] }
  }
  return { patch: result, clearPaths: [] }
}

/**
 * Patches form values when watched driver fields change (after initial mount).
 * Used to remove dependent selections when a mode or category changes.
 */
export interface FormValueSync {
  dependsOn: string[]
  apply: (
    values: Record<string, unknown>,
    changedKeys: string[],
  ) => FormValueSyncApplyResult | undefined
  /**
   * Form paths this sync may write when a listed driver changes. When omitted,
   * top-level keys returned from `apply` are owned for that run.
   */
  ownedPaths?: readonly string[]
  /** Touched paths that must never be overwritten by this sync. */
  preserveTouchedPaths?: readonly string[]
}

/** Properties shared by every leaf field config. */
export interface BaseFieldConfig {
  /** Form value key; also the basis of the generated control id. */
  name: string
  label: string
  /**
   * Visible vs screen-reader-only labeling. Parent headings may replace redundant
   * visible labels; the accessible name always comes from `label`.
   * @default 'visible'
   */
  labelVisibility?: FieldLabelVisibility
  /**
   * Overrides control scale only; does not change sibling field rhythm. Rare —
   * prefer section `density` on shells, groups, or arrays.
   */
  controlSizeOverride?: FieldSize
  /**
   * Width of the field wrapper within its container — see `FIELD_WIDTHS`.
   *
   * **Intrinsic** (`xs` ~64px, `sm`, `md`, `lg`, `xl`, `auto`): capped width; use
   * `auto` or fractions inside a `kind: 'row'`. In anatomy rows, `auto` uses
   * row-scoped intrinsic sizing/spill so column width tracks label∪control and
   * below-label hints wrap inside that column. Standalone fields with `digits`
   * usually keep `full` so label and hint span the column.
   *
   * **Row fractions** (`full`, `1/2`, `1/3`, `2/3`, `1/4`, `3/4`): meaningful
   * only inside `kind: 'row'` — distributes flex grow weight on a base-12 scale.
   *
   * @default full
   */
  width?: FieldWidth
  hint?: string | FieldHintConfig
  /**
   * Optional singular/plural noun phrases for generated placeholders, constraint
   * hints, and validation copy when the visible label is not grammatical alone.
   */
  noun?: FieldNoun
  /** Informational metadata below the control — resolved from other field values. */
  derivedMeta?: FieldDerivedMetaConfig
  /** Same-turn sibling write when this field's value changes (not a standing watch). */
  assignOnValueChange?: FieldAssignOnValueChange
  /**
   * When false, keeps this field's value after conditional unmount. Defaults to the
   * form's `shouldUnregister` policy when omitted.
   */
  shouldUnregister?: boolean
  /** Keep an absent value absent until edited when no explicit default is supplied. */
  omitImplicitDefault?: boolean
  /** Renders the label `[i]` InfoTooltip. */
  info?: ReactNode
  /** Optional label-row actions rendered beside the visible field name. */
  labelActions?: readonly FieldLabelActionConfig[]
  required?: boolean
  disabled?: boolean
  /**
   * Conditional rendering — field is required only while visible. List every
   * field name `visibleWhen` reads in `dependsOn` so the renderer can subscribe
   * narrowly via `useWatch`.
   */
  visibility?: FieldVisibility
  interactivity?: FieldInteractivity
  /** Trailing divider after this field — `faint` | `subtle` | `default` | `strong` (border ladder). */
  separator?: FieldSeparator
  /**
   * Visual shell around the full field anatomy (label + control + messages).
   * Discriminated union — not a flat enum:
   *
   * - omitted — resolves from ancestor `fieldChrome` cascade, section suppression, or
   *   `{ variant: 'container' }` when this field is a top-level form unit
   * - `{ variant: 'none' }` — explicit opt-out (replaces deprecated `plain`)
   * - `{ variant: 'container', tone? }` — solid bg + border + 16px padding
   * - `{ variant: 'panel', tone? }` — filled panel wash
   * - `{ variant: 'outline', tone? }` — border-only inset
   *
   * Distinct from FieldGroup `chrome` (fieldset treatment) and dependent rail/panel chrome.
   */
  chrome?: FieldChrome
  /**
   * Presentation overrides for option-backed fields (`select`, `combobox`, …).
   * `readOnlyWhen` swaps the control for read-only chrome when it returns true
   * (e.g. only one option remains).
   */
  presentation?: FieldPresentationConfig
}
export {
  OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS,
  OPTIONAL_DISCLOSURE_FIELD_KINDS,
  type OptionalDisclosureCompatibleFieldKind,
  type OptionalDisclosureFieldKind,
  fieldConfigSupportsOptionalDisclosure,
  fieldKindIsOptionalDisclosureCompatible,
  formatOptionalDisclosureCompatibleKinds,
} from './optional-disclosure-compatibility.lib'

/** Prompt before clearing optional dependent or disclosure field content. */
export type ConfirmBeforeClearConfig = {
  headline: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: 'primary' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'text'
  /** When omitted, confirm if any cleared leaf field has meaningful content. */
  shouldConfirm?: (
    values: Record<string, unknown>,
    context: { namePrefix?: string; clearingFieldNames: readonly string[] },
  ) => boolean
}

/**
 * Display-only line for a labeled disclosure. `resolve` may read `open` so the
 * copy can differ while the structured value is present. It must not write form state.
 */
export type OptionalDisclosureSummary = {
  dependsOn: readonly string[]
  resolve: (values: Record<string, unknown>, state: { open: boolean }) => string | undefined
}

/**
 * Read-only inherited source shown while an override is open. Uses the same
 * `dependsOn` map as `summary`; catalog context comes from the closure.
 */
export type OptionalDisclosureSourcePreview = {
  dependsOn: readonly string[]
  resolve: (values: Record<string, unknown>) => { label: string; text: string } | undefined
}

/** Disables the add action from watched form values while collapsed. */
export type OptionalDisclosureAddGate = {
  dependsOn: readonly string[]
  disabledWhen: (values: Record<string, unknown>) => boolean
  disabledReasonWhen?: (values: Record<string, unknown>) => string | undefined
}

export type OptionalDisclosureIntent = 'add' | 'override'

/**
 * Collapse empty optional fields behind an add or override control.
 * `intent` selects the default action copy and icon. `addLabel` and `removeLabel`
 * replace that visible copy and its accessible name when the phrase is not the default.
 */
export type OptionalDisclosureConfig = {
  intent: OptionalDisclosureIntent
  /**
   * Noun phrase for generated action labels when the field label or group legend
   * is not a good action subject. Does not change visible field/legend copy.
   */
  actionSubject?: string
  /** Complete phrase. When set, this is both the collapsed label and its accessible name. */
  addLabel?: string
  /** Complete phrase. When set, this is both the open label and its accessible name. */
  removeLabel?: string
  /** When true (default), populated values keep the field expanded. */
  expandWhenPopulated?: boolean
  /** When true, a present object value (including empty nested arrays) keeps the group expanded. */
  expandWhenPresent?: boolean
  /** When set, removing populated content prompts before clearing. */
  confirmBeforeClear?: ConfirmBeforeClearConfig
  /**
   * Keep the section label visible when collapsed, with the add action on that
   * row and `summary` underneath. Scalar disclosures leave this unset.
   */
  labeled?: boolean
  /**
   * While open, whether the control region hosts an editor or copy-only body.
   * Producers must set explicitly on fields without an interactive open editor.
   */
  openParticipation?: 'interactive' | 'copyOnly'
  /**
   * Value written on remove / cleared absence (D3). Omitted values use the field
   * registration default.
   */
  absentValue?: unknown
  /** Inherited or status text. `seedWhen` receives these `dependsOn` values. */
  summary?: OptionalDisclosureSummary
  /** Inherited source block while open. Collapsed shells do not render it. */
  sourcePreview?: OptionalDisclosureSourcePreview
  /** Value written when the add action opens a structured field. */
  seedWhen?: (values: Record<string, unknown>) => unknown
  /**
   * Optional object group only: whether `seedWhen` runs when the add action opens
   * the editor. Defaults to seeding only when the watched object is absent or empty.
   */
  shouldSeedWhen?: (watched: unknown) => boolean
  /**
   * Scalar optional fields may override when a stored value keeps the disclosure
   * expanded. Defaults to a non-empty numeric or string value.
   */
  populatedWhen?: (value: unknown) => boolean
  /** Disables the add action. Does not disable an open editor. */
  addDisabled?: boolean
  /** Disables the add action from watched values; optional caption while collapsed. */
  addGate?: OptionalDisclosureAddGate
  /**
   * Optional object group only: root RHF paths that count as populated (OR). When
   * omitted, the group's `name` object path is watched instead.
   */
  watchPaths?: readonly string[]
  /**
   * Optional object group only: root paths cleared on remove. Defaults to the
   * group's `name` when `watchPaths` is omitted.
   */
  clearPaths?: readonly string[]
}

/** Attached trailing action on a text-like field — operation failure stays outside RHF validation. */
export type TrailingFieldActionConfig = {
  label: string
  /** Optional decorative icon rendered before the label. */
  icon?: ReactNode
  onAction: () => void | Promise<void>
  disabled?: boolean
  pending?: boolean
  /** Caller-owned operation error — not RHF field validation. */
  error?: string
}

/** Text action on a field label row (for example clear or restore). */
export type FieldLabelActionConfig = {
  id: string
  label: string
  accessibleName: string
  onAction: () => void | Promise<void>
  disabled?: boolean
}
