import {
  CAMPAIGN_AVAILABILITY_FILTER_DEFAULT,
  CONTENT_CUSTOMIZATION_FILTER_DEFAULT,
  CONTENT_CUSTOMIZATION_FILTER_ENTRIES,
  CONTENT_CUSTOMIZATION_FILTER_TERM,
  isContentCustomizationFilterValue,
  matchesContentCustomizationFilter,
  type CampaignAvailabilityFilter,
  type ContentCustomizationFilterValue,
  type ContentStatus,
  type WithCampaignAccess,
  type ContentTypeKey,
  CATALOG_LAYER_TERM,
} from '@rpg/contracts'
import {
  createEqualsFilter,
  createFilterSchema,
  createTextFilter,
  type FilterFieldDef,
  type FilterSchema,
} from '@rpg/ui/filters'

import { isContentOverlayFailureOverviewRow } from '../list/content-overlay-overview.lib'
import {
  contentOverviewRowCampaignAvailabilityFilterValue,
  contentOverviewSchemaRowIsCampaignAvailable,
  contentRowPassesCampaignAvailabilityFilter,
} from './content-availability-table.lib'

import type { ContentBase } from './content-table-config'
import { CATALOG_LAYER_BADGE, type CatalogLayer } from './catalog-layer-badge'
import { CONTENT_STATUS_BADGE } from './content-status-badge'
import { shouldPresentCatalogLayer } from '../content-type-presentation'
import {
  CAMPAIGN_ACCESS_TABLE_FILTER_ALL,
  CAMPAIGN_ACCESS_TABLE_FILTER_AVAILABLE,
  CAMPAIGN_ACCESS_TABLE_FILTER_LABEL,
  CAMPAIGN_ACCESS_TABLE_FILTER_UNAVAILABLE,
} from '@/features/content/lib/campaign-access/campaign-access-table-labels'
import { isContentTypeOverlayParticipant } from '../customization/content-overlay-participant.lib'

export type ContentOverviewBaseFilterState = {
  name?: string
  catalogLayer?: CatalogLayer
  status?: ContentStatus
  customizationFilter?: ContentCustomizationFilterValue
  campaignAvailability?: CampaignAvailabilityFilter
}

type OverviewRow = WithCampaignAccess<ContentBase>

export function createContentNameFilter<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(): FilterFieldDef<TData, TState> {
  return createTextFilter<TData, ContentOverviewBaseFilterState, 'name'>({
    id: 'name',
    label: 'Name',
    placeholder: 'Search…',
    control: 'search',
    url: { key: 'q' },
    getSearchText: (row: TData) => row.name,
  }) as unknown as FilterFieldDef<TData, TState>
}

export function createCatalogLayerFilter<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(): FilterFieldDef<TData, TState> {
  return createEqualsFilter<TData, ContentOverviewBaseFilterState, 'catalogLayer', CatalogLayer>({
    id: 'catalogLayer',
    label: CATALOG_LAYER_TERM.label,
    placement: 'advanced',
    width: 'md',
    options: (Object.keys(CATALOG_LAYER_BADGE) as CatalogLayer[]).map((value) => ({
      value,
      label: CATALOG_LAYER_BADGE[value].label,
    })),
    getValue: (row: TData) => row.catalogLayer,
  }) as unknown as FilterFieldDef<TData, TState>
}

export function createContentStatusFilter<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(): FilterFieldDef<TData, TState> {
  return createEqualsFilter<TData, ContentOverviewBaseFilterState, 'status', ContentStatus>({
    id: 'status',
    label: 'Status',
    placement: 'advanced',
    width: 'md',
    options: (Object.keys(CONTENT_STATUS_BADGE) as ContentStatus[]).map((value) => ({
      value,
      label: CONTENT_STATUS_BADGE[value].label,
    })),
    getValue: (row: TData) => row.status,
  }) as unknown as FilterFieldDef<TData, TState>
}

export function createContentCustomizationFilterField<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(): FilterFieldDef<TData, TState> {
  return createEqualsFilter<
    TData,
    ContentOverviewBaseFilterState,
    'customizationFilter',
    ContentCustomizationFilterValue
  >({
    id: 'customizationFilter',
    label: CONTENT_CUSTOMIZATION_FILTER_TERM.label,
    placement: 'advanced',
    width: 'md',
    defaultValue: CONTENT_CUSTOMIZATION_FILTER_DEFAULT,
    showAllOption: false,
    isValueConstraining: (value) => value !== 'all',
    options: (
      Object.keys(CONTENT_CUSTOMIZATION_FILTER_ENTRIES) as ContentCustomizationFilterValue[]
    ).map((value) => ({
      value,
      label: CONTENT_CUSTOMIZATION_FILTER_ENTRIES[value].label,
    })),
    getValue: () => CONTENT_CUSTOMIZATION_FILTER_DEFAULT,
    matches: (row, value) =>
      isContentCustomizationFilterValue(value)
        ? matchesContentCustomizationFilter(row, value)
        : false,
  }) as unknown as FilterFieldDef<TData, TState>
}

export function createCampaignAvailabilityFilterField<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(): FilterFieldDef<TData, TState> {
  return createEqualsFilter<
    TData,
    ContentOverviewBaseFilterState,
    'campaignAvailability',
    CampaignAvailabilityFilter
  >({
    id: 'campaignAvailability',
    label: CAMPAIGN_ACCESS_TABLE_FILTER_LABEL,
    placement: 'advanced',
    width: 'lg',
    defaultValue: CAMPAIGN_AVAILABILITY_FILTER_DEFAULT,
    showAllOption: false,
    isValueConstraining: (value) => value !== 'all',
    url: { key: 'availability' },
    options: [
      { label: CAMPAIGN_ACCESS_TABLE_FILTER_AVAILABLE, value: 'available' },
      { label: CAMPAIGN_ACCESS_TABLE_FILTER_UNAVAILABLE, value: 'unavailable' },
      { label: CAMPAIGN_ACCESS_TABLE_FILTER_ALL, value: 'all' },
    ],
    getValue: (row) => contentOverviewRowCampaignAvailabilityFilterValue(row),
    matches: (row, value) =>
      contentRowPassesCampaignAvailabilityFilter(row, value as CampaignAvailabilityFilter),
  }) as unknown as FilterFieldDef<TData, TState>
}

/** Unresolved rows must not satisfy explicit content-domain filters. */
function guardContentDomainFilterField<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(field: FilterFieldDef<TData, TState>): FilterFieldDef<TData, TState> {
  const previousMatches = field.matches
  return {
    ...field,
    matches: (row, value, state) => {
      if (isContentOverlayFailureOverviewRow(row)) return false
      return previousMatches(row, value, state)
    },
  }
}

/** Wraps content-specific fields with shared overview filters. */
export function buildContentFilterSchema<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(
  contentType: ContentTypeKey,
  contentFields: ReadonlyArray<FilterFieldDef<TData, TState>>,
): FilterSchema<TData, TState> {
  return createFilterSchema(
    [
      createContentNameFilter<TData, TState>(),
      ...contentFields.map(guardContentDomainFilterField),
      ...(shouldPresentCatalogLayer(contentType)
        ? [createCatalogLayerFilter<TData, TState>()]
        : []),
      createContentStatusFilter<TData, TState>(),
      createCampaignAvailabilityFilterField<TData, TState>(),
      ...(isContentTypeOverlayParticipant(contentType)
        ? [createContentCustomizationFilterField<TData, TState>()]
        : []),
    ],
    {
      availability: { isAvailable: (row) => contentOverviewSchemaRowIsCampaignAvailable(row) },
    },
  )
}

/** Removes a field from a module-level schema constant. */
export function omitContentFilterField<
  TData extends OverviewRow,
  TState extends ContentOverviewBaseFilterState,
>(schema: FilterSchema<TData, TState>, fieldId: string): FilterSchema<TData, TState> {
  return createFilterSchema(
    schema.fields.filter((field) => field.id !== fieldId),
    {
      availability: schema.availability,
      sanitizeState: schema.sanitizeState,
      normalizeChange: schema.normalizeChange,
    },
  )
}
