import { useMemo, useState } from 'react'

import type {
  ContentTypeKey,
  ResolvedContentCampaignAccess,
  ViewerCharacterRelationships,
  WithCampaignAccess,
} from '@rpg/contracts'
import { toPlayerContentVisibility, type ContentViewer } from '@rpg/contracts'
import { SortableHeader, type ColumnDef } from '@rpg/ui'

import {
  CONTENT_OVERVIEW_USED_BY_ALL_CHARACTERS_LABEL,
  CONTENT_OVERVIEW_USED_BY_ALL_CHARACTERS_TOOLTIP,
} from '../labels'
import { ContentCatalogLayerBadge } from '../customization/components/content-catalog-layer-badge'
import { ContentOverviewNameCell } from './content-overview-name-cell'
import { contentOverviewListQueryKey } from './content-overview-query-keys'
import { createOverviewColumnDefsSignature } from './content-overview-columns.lib'
import { type ContentBase, type ContentOverviewNameColumnMeta } from './content-table-config'
import { resolveReadSurfaceCampaignAccess } from '../campaign-access/resolve-read-surface-campaign-access'
import {
  isContentOverlayFailureOverviewRow,
  overlayFailureOverviewStatusLabel,
} from '../list/content-overlay-overview.lib'
import type { UsedByOverviewColumnMeta } from '@/lib/usage-references/build-used-by-overview-column'

/**
 * Keeps a stable column-def reference when overview routes pass a freshly allocated
 * array each render (e.g. `classColumns(campaignId)` inline in JSX).
 */
export function useStableOverviewColumns<T>(
  columns: ColumnDef<T, unknown>[],
): ColumnDef<T, unknown>[] {
  const signature = createOverviewColumnDefsSignature(columns as ColumnDef<unknown>[])
  const [cached, setCached] = useState({ signature, columns })

  if (cached.signature !== signature) {
    setCached({ signature, columns })
  }

  return cached.columns
}

type OverviewNameRow = ContentBase & {
  id: string
  kind?: unknown
  viewerCharacterRelationships?: ViewerCharacterRelationships
}

/** Injects manager utility-row context into the shared overview name column. */
export function patchOverviewColumns<T extends OverviewNameRow>(
  columns: ColumnDef<T, unknown>[],
  context: {
    canManage: boolean
    campaignId: string
    contentTypeKey: ContentTypeKey
    viewer: ContentViewer
    getEditHref?: (row: T) => string
    readOnly?: boolean
  },
): ColumnDef<T, unknown>[] {
  const queryKeyFn = (campaignId: string) =>
    contentOverviewListQueryKey(campaignId, context.contentTypeKey)
  const campaignAccessForRow = (row: T): ResolvedContentCampaignAccess =>
    resolveReadSurfaceCampaignAccess(
      context.contentTypeKey,
      (row as unknown as WithCampaignAccess<ContentBase>).campaignAccess,
    )

  return columns.map((column) => {
    const columnId = column.id ?? (column as { accessorKey?: string }).accessorKey
    const usedByMeta = column.meta as UsedByOverviewColumnMeta | undefined

    if (columnId === 'usedBy' && context.canManage && usedByMeta?.overviewCharactersUsageScope) {
      const columnLabel = CONTENT_OVERVIEW_USED_BY_ALL_CHARACTERS_LABEL
      const scopeTooltip = CONTENT_OVERVIEW_USED_BY_ALL_CHARACTERS_TOOLTIP

      return {
        ...column,
        header: ({ column: tableColumn }) => (
          <SortableHeader column={tableColumn} label={columnLabel} info={scopeTooltip}>
            {columnLabel}
          </SortableHeader>
        ),
        meta: {
          ...column.meta,
          label: columnLabel,
        },
      } as ColumnDef<T, unknown>
    }

    const accessorKey = (column as { accessorKey?: string }).accessorKey
    if (accessorKey === 'catalogLayer') {
      return {
        ...column,
        cell: ({ row }) => (
          <ContentCatalogLayerBadge
            size="sm"
            catalogLayer={row.original.catalogLayer}
            modified={context.canManage && row.original.customization?.state === 'modified'}
          />
        ),
      }
    }

    if (accessorKey !== 'name') {
      return column
    }

    const meta = column.meta as ContentOverviewNameColumnMeta<T> | undefined
    const overviewNameHref = meta?.overviewNameHref

    return {
      ...column,
      cell: ({ row }) => (
        <ContentOverviewNameCell
          name={row.getValue<string>('name')}
          status={row.original.status}
          campaignAccess={campaignAccessForRow(row.original)}
          playerVisibility={toPlayerContentVisibility(
            campaignAccessForRow(row.original),
            context.viewer,
          )}
          nameHref={overviewNameHref?.(row.original)}
          editHref={
            !context.readOnly && context.canManage && context.getEditHref
              ? context.getEditHref(row.original)
              : undefined
          }
          canManage={context.canManage}
          campaignId={context.campaignId}
          contentTypeKey={context.contentTypeKey}
          queryKeyFn={queryKeyFn}
          statusLabel={overlayFailureOverviewStatusLabel(row.original)}
          omitAccessMetadata={isContentOverlayFailureOverviewRow(row.original)}
          duplicateSource={
            context.readOnly || isContentOverlayFailureOverviewRow(row.original)
              ? undefined
              : {
                  id: row.original.id,
                  name: row.original.name,
                  catalogLayer: row.original.catalogLayer,
                  kind: row.original.kind,
                }
          }
          viewerCharacterRelationships={row.original.viewerCharacterRelationships}
        />
      ),
    }
  })
}

type OverviewTableRow<T> = {
  original: T
  getValue: (columnId: string) => unknown
}

type OverviewSortingFn<T> = (
  rowA: OverviewTableRow<T>,
  rowB: OverviewTableRow<T>,
  columnId: string,
) => number

function overlayFailureSortPosition<T>(row: OverviewTableRow<T>): number | null {
  return isContentOverlayFailureOverviewRow(row.original) ? 1 : null
}

function guardSortingFn<T>(previous: unknown): OverviewSortingFn<T> {
  const base: OverviewSortingFn<T> =
    typeof previous === 'function'
      ? (previous as OverviewSortingFn<T>)
      : (rowA, rowB, columnId) => {
          const left = rowA.getValue(columnId)
          const right = rowB.getValue(columnId)
          if (left === right) return 0
          if (left == null) return 1
          if (right == null) return -1
          return left > right ? 1 : -1
        }

  return (rowA, rowB, columnId) => {
    const aOverlay = overlayFailureSortPosition(rowA)
    const bOverlay = overlayFailureSortPosition(rowB)
    if (aOverlay !== null && bOverlay !== null) return 0
    if (aOverlay !== null) return 1
    if (bOverlay !== null) return -1
    return base(rowA, rowB, columnId)
  }
}

function guardOverviewColumnsForOverlayFailures<T>(
  columns: ColumnDef<T, unknown>[],
): ColumnDef<T, unknown>[] {
  return columns.map((column) => {
    const columnId = column.id ?? (column as { accessorKey?: string }).accessorKey
    if (columnId === 'name') return column

    const accessorKey = (column as { accessorKey?: string }).accessorKey
    const previousAccessorFn = (column as { accessorFn?: (row: T, index: number) => unknown })
      .accessorFn
    const previousCell = column.cell
    const previousFilterFn = column.filterFn
    const sortingEnabled = column.enableSorting !== false

    const accessorFn =
      previousAccessorFn || accessorKey
        ? (row: T, index: number) => {
            if (isContentOverlayFailureOverviewRow(row)) {
              return undefined
            }
            if (previousAccessorFn) {
              return previousAccessorFn(row, index)
            }
            if (accessorKey) {
              return (row as Record<string, unknown>)[accessorKey]
            }
            return undefined
          }
        : undefined

    return {
      ...column,
      ...(accessorFn ? { accessorFn } : {}),
      ...(sortingEnabled
        ? { sortingFn: guardSortingFn(column.sortingFn), sortUndefined: 'last' as const }
        : {}),
      filterFn:
        typeof previousFilterFn === 'function'
          ? (row, columnId, filterValue, addMeta) => {
              if (isContentOverlayFailureOverviewRow(row.original)) {
                if (filterValue == null || filterValue === '') return true
                return false
              }
              return previousFilterFn(row, columnId, filterValue, addMeta)
            }
          : previousFilterFn,
      cell: (context) => {
        if (isContentOverlayFailureOverviewRow(context.row.original)) {
          return '—'
        }
        if (typeof previousCell === 'function') {
          return previousCell(context)
        }
        return null
      },
    }
  })
}

export function useOverviewColumnsWithNameContext<T extends OverviewNameRow>(
  columns: ColumnDef<T, unknown>[],
  context: {
    canManage: boolean
    campaignId: string
    contentTypeKey: ContentTypeKey
    viewer: ContentViewer
    getEditHref?: (row: T) => string
    readOnly?: boolean
  },
): ColumnDef<T, unknown>[] {
  const stableColumns = useStableOverviewColumns(columns)

  return useMemo(
    () =>
      guardOverviewColumnsForOverlayFailures(
        patchOverviewColumns(stableColumns, {
          canManage: context.canManage,
          campaignId: context.campaignId,
          contentTypeKey: context.contentTypeKey,
          viewer: context.viewer,
          getEditHref: context.getEditHref,
          readOnly: context.readOnly,
        }),
      ),
    [
      stableColumns,
      context.canManage,
      context.campaignId,
      context.contentTypeKey,
      context.viewer,
      context.getEditHref,
      context.readOnly,
    ],
  )
}
