import type { ReactNode, Ref } from 'react'

import type { PickerSearchOptions } from '../../../lib/picker-search.types'
import type { FieldSize } from '../anatomy/field.client'
import type { ResolveComboboxOptionLabel } from './combobox-field.lib'

export interface ComboboxFieldOption {
  label: string
  value: string
  disabled?: boolean
  /** Shown in the panel when the option is disabled (e.g. cross-list defense exclusion). */
  disabledReason?: string
  /** Secondary line text (e.g. source badge copy). Included in combobox search matching. */
  metadata?: string
  /** Optional classification shown inline after the label (`Name · Classification`). */
  classification?: string
  /** Dimension slugs for panel filters (not shown in the row UI). */
  filterValues?: Readonly<Record<string, string>>
  /** Additional searchable strings (aliases, semantic terms). Matched as keywords in combobox search. */
  searchTerms?: readonly string[]
  /** Alternative names matched as keywords in combobox search. */
  aliases?: readonly string[]
  search?: PickerSearchOptions
}

export interface ComboboxSelectedItemRenderContext {
  onRemove: () => void
  disabled?: boolean
  size: FieldSize
}

/** Custom renderer for a selected value in multi-select mode (replaces the default badge). */
export type ComboboxRenderSelectedItem = (
  option: ComboboxFieldOption,
  context: ComboboxSelectedItemRenderContext,
) => ReactNode

export interface ComboboxOptionRenderContext {
  selected: boolean
  disabled: boolean
  size: FieldSize
}

/** Content-only customization for dropdown option interiors. */
export type ComboboxRenderOption = (
  option: ComboboxFieldOption,
  context: ComboboxOptionRenderContext,
) => ReactNode

/** Optional combobox panel resolver; defaults to {@link filterOptions} order when omitted. */
export type ResolveComboboxFilteredOptions = (
  options: ComboboxFieldOption[],
  query: string,
  selected: string[],
) => ComboboxFieldOption[]

export interface ComboboxFieldControlProps {
  label: string
  options: ComboboxFieldOption[]
  multiple: boolean
  max?: number
  selected: string[]
  onChange?: (value: string | string[]) => void
  onBlur?: () => void
  disabled?: boolean
  loading?: boolean
  size: FieldSize
  placeholder: string
  /** Open-panel search input placeholder; derived from `noun` when omitted at the field shell. */
  searchPlaceholder?: string
  emptyMessage: string
  /** When false, the panel omits the search row and keyboard nav targets the listbox. */
  enableSearch?: boolean
  renderSelectedItem?: ComboboxRenderSelectedItem
  /** Custom interior for dropdown options; primitive retains label-only fallback and a11y name. */
  renderOption?: ComboboxRenderOption
  /** Custom filter/rank for panel options; selected values must remain visible when set. */
  resolveFilteredOptions?: ResolveComboboxFilteredOptions
  /** Labels for selected values missing from `options` (e.g. stale catalog slugs). */
  resolveOptionLabel?: ResolveComboboxOptionLabel
  /** Optional filter row below search — hosts own filter UI and state. */
  filter?: React.ReactNode
  clearable?: boolean
  clearAccessibleName?: string
  onClear?: () => void
  triggerRef?: Ref<HTMLButtonElement>
  /** When the trigger is not labelled by a visible field label (open optional disclosure). */
  triggerAccessibleName?: string
}
