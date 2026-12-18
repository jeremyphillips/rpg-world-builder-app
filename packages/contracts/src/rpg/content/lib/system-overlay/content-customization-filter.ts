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

/**
 * Plan B list contract: apply `matchesContentCustomizationFilter` to the full list (after
 * viewer visibility and other structured filters), then count, then paginate via the dashboard
 * `ContentOverviewTable` / `useContentOverviewTable` path — do not count or page before this
 * step and do not add a second ordering implementation.
 */
