import type { ReactNode } from 'react'

import type { FieldNoun } from '@rpg/contracts'

import type { ButtonVariantProps } from './button.variants'
import type { PickerSearchOptions } from '../../lib/picker-search.types'

export type { PickerSearchOptions } from '../../lib/picker-search.types'

export type ButtonDropdownWidth = 'full' | 'fit'

/** `addIcon` — ghost icon-sm add trigger (master-detail list header). */
export type ButtonDropdownTriggerPresentation = 'labeled' | 'addIcon'

export type ButtonDropdownLeafItem = {
  kind?: 'leaf'
  id: string
  label: string
  /** Visible name when the leaf is shown outside its preset family (search, root). */
  externalLabel?: string
  metadata?: string
  groupId?: string
  classification?: string
  searchTerms?: readonly string[]
  aliases?: readonly string[]
  search?: PickerSearchOptions
  disabled?: boolean
  disabledReason?: string
  note?: string
  /** Search-only family section heading when root search expands a matching family. */
  searchFamilyLabel?: string
}

export type ButtonDropdownFamilyItem = {
  kind: 'family'
  /** Navigation id — not passed to `onSelectItem`. */
  id: string
  label: string
  groupId?: string
  disabled?: boolean
  disabledReason?: string
  children: ButtonDropdownLeafItem[]
}

export type ButtonDropdownItem = ButtonDropdownLeafItem | ButtonDropdownFamilyItem

export function isButtonDropdownFamilyItem(
  item: ButtonDropdownItem,
): item is ButtonDropdownFamilyItem {
  return item.kind === 'family'
}

export function isButtonDropdownLeafItem(item: ButtonDropdownItem): item is ButtonDropdownLeafItem {
  return !isButtonDropdownFamilyItem(item)
}

export type ButtonDropdownGroup = {
  id: string
  label: string
}

type ButtonDropdownSharedProps = {
  /** Trigger label — also used for listbox aria labels. */
  label: string
  groups: readonly ButtonDropdownGroup[]
  items: readonly ButtonDropdownItem[]
  emptyMessage?: string
  onSelectItem: (id: string) => void
  variant?: ButtonVariantProps['variant']
  size?: ButtonVariantProps['size']
  /** Optional icon before the trigger label — callers supply add semantics explicitly. */
  leadingIcon?: ReactNode
  /** Trigger width — `fit` sizes to content; defaults to `full` (no width override). */
  width?: ButtonDropdownWidth
  className?: string
  /** Trigger chrome — `addIcon` matches master-detail default add control. */
  triggerPresentation?: ButtonDropdownTriggerPresentation
  /** When true, supporting metadata may wrap instead of truncating. */
  supportingWrap?: boolean
  /** When false, suppress alias captions on leaf rows (acquisition menus). */
  showItemAliases?: boolean
  /** Controlled open state — pairs with `onOpenChange`. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** When the menu opens, drill into this family navigation id when present. */
  defaultFamilyNavId?: string
}

/** Searchable menus derive panel copy from `noun` (or `searchNoun` when the subject differs). */
export type ButtonDropdownSearchableProps = ButtonDropdownSharedProps & {
  enableSearch?: true
  /** Semantic search subject — not inferred from the trigger label. */
  noun: FieldNoun
  /** When the searchable subject differs from the primary collection noun. */
  searchNoun?: FieldNoun
}

export type ButtonDropdownNonSearchableProps = ButtonDropdownSharedProps & {
  enableSearch: false
  noun?: never
  searchNoun?: never
}

export type ButtonDropdownProps = ButtonDropdownSearchableProps | ButtonDropdownNonSearchableProps
