import { keysFromEntries, termOptionsFromEntries } from '../../../vocab/enum-schema'
import type { CatalogLayer } from '../../../vocab/catalog-layer'
import type { GameTermEntry, VocabularyTerm } from '../../../vocab/types'

import type { ContentCustomizationSummary } from './changes/types'

export const CONTENT_CUSTOMIZATION_FILTER_TERM = {
  label: 'Customization',
  description: 'Filter catalog list rows by whether the campaign overlay changed system content.',
  sentence: {
    singular: 'customization filter',
    plural: 'customization filters',
  },
} as const satisfies VocabularyTerm

export const CONTENT_CUSTOMIZATION_FILTER_ENTRIES = {
  all: {
    label: 'All',
    description: 'Every row, including homebrew and unresolved overlay failures.',
    sentence: {
      singular: 'all customization filter',
      plural: 'all customization filters',
    },
  },
  modified: {
    label: 'Modified',
    description: 'System rows whose overlay differs from the seed catalog.',
    sentence: {
      singular: 'modified customization filter',
      plural: 'modified customization filters',
    },
  },
  unmodified: {
    label: 'Unmodified',
    description: 'System rows with no overlay changes, including persisted no-op patches.',
    sentence: {
      singular: 'unmodified customization filter',
      plural: 'unmodified customization filters',
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type ContentCustomizationFilterValue = keyof typeof CONTENT_CUSTOMIZATION_FILTER_ENTRIES

export const CONTENT_CUSTOMIZATION_FILTER_VALUES = keysFromEntries(
  CONTENT_CUSTOMIZATION_FILTER_ENTRIES,
)

export const CONTENT_CUSTOMIZATION_FILTER_OPTIONS = termOptionsFromEntries(
  CONTENT_CUSTOMIZATION_FILTER_ENTRIES,
)

export const CONTENT_CUSTOMIZATION_FILTER_DEFAULT: ContentCustomizationFilterValue = 'all'

export function isContentCustomizationFilterValue(
  value: unknown,
): value is ContentCustomizationFilterValue {
  return (
    typeof value === 'string' &&
    (CONTENT_CUSTOMIZATION_FILTER_VALUES as readonly string[]).includes(value)
  )
}

export type ContentCustomizationFilterableRow = {
  catalogLayer: CatalogLayer
  customization?: ContentCustomizationSummary
}

export function matchesContentCustomizationFilter(
  row: ContentCustomizationFilterableRow,
  filter: ContentCustomizationFilterValue,
): boolean {
  if (filter === 'all') return true
  if (row.catalogLayer !== 'system') return false
  const state = row.customization?.state
  if (filter === 'modified') return state === 'modified'
  if (filter === 'unmodified') return state === 'unmodified'
  return false
}

/** Shared client-side pagination helper for catalog list processing. */
export function sliceCatalogListPage<T>(rows: readonly T[], page: number, pageSize: number): T[] {
  const safePage = Math.max(1, page)
  const start = (safePage - 1) * pageSize
  return rows.slice(start, start + pageSize)
}

/**
 * Plan B list contract: apply `matchesContentCustomizationFilter` to the full list (after
 * viewer visibility and other structured filters), then count, then paginate. Dashboard
 * catalog overviews apply the same predicate through `buildContentFilterSchema` before the
 * overview table paginates — do not count or page before this step.
 */
export function projectContentCustomizationListView<
  T extends ContentCustomizationFilterableRow,
>(input: {
  rows: readonly T[]
  filter: ContentCustomizationFilterValue
  page: number
  pageSize: number
}): { filteredCount: number; pageRows: T[] } {
  const filtered = input.rows.filter((row) => matchesContentCustomizationFilter(row, input.filter))
  return {
    filteredCount: filtered.length,
    pageRows: sliceCatalogListPage(filtered, input.page, input.pageSize),
  }
}
