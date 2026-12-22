import * as React from 'react'

import {
  PICKER_DISABLED_REASON_SELECTION_FULL,
  type FeatPickerItem,
  type FeatPickConfiguration,
} from '@rpg/contracts'
import { resolveCatalogPickerRowActionPhase, type CatalogPickerTab } from '@rpg/ui'

import type { EntitySummaryModel } from '@/features/content/lib/entity/summary/entity-summary.types'
import { CatalogEntityPickerSheet, createCatalogEntityRowRenderer } from '@/features/content'

import {
  resolvePickerCapacityTooltip,
  resolvePickerMutationCopy,
  resolvePickerPendingLabel,
} from '../../../../lib/picker/picker-mutation-family'
import { CatalogPickerResultsState } from '../../../picker/results/catalog-picker-results-state'
import type { FeatsPickerPendingAcquisition } from '../../../../hooks/use-feats-step'
import { FeatConfigInlineEditor } from './feat-config-inline-editor'

const FEAT_PICKER_ELIGIBILITY_TABS: readonly CatalogPickerTab[] = [
  { id: 'eligible', label: 'Eligible' },
  { id: 'all', label: 'All' },
]

export type FeatPickerDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  items: readonly FeatPickerItem[]
  selectedIds: readonly string[]
  replaceMode: boolean
  showsEligibleAll: boolean
  pendingAcquisition: FeatsPickerPendingAcquisition | null
  onAcquire: (featId: string) => void
  onRelease: (featId: string) => void
  onApplyPendingConfiguration: (configuration: FeatPickConfiguration) => void
  onCancelPendingAcquisition: () => void
}

function featPickerTabForItem(item: FeatPickerItem): string {
  return item.state.canSelect || item.state.isAlreadySelected ? 'eligible' : 'all'
}

export function FeatPickerDrawer({
  open,
  onOpenChange,
  title,
  description,
  items,
  selectedIds,
  replaceMode,
  showsEligibleAll,
  pendingAcquisition,
  onAcquire,
  onRelease,
  onApplyPendingConfiguration,
  onCancelPendingAcquisition,
}: FeatPickerDrawerProps) {
  const genericSelection = resolvePickerMutationCopy('genericSelection')
  const acquirePendingLabel = resolvePickerPendingLabel('genericSelection', 'acquire')
  const releasePendingLabel = resolvePickerPendingLabel('genericSelection', 'release')
  const capacityTooltip = resolvePickerCapacityTooltip('genericSelection')

  const transformVisibleItems = React.useCallback(
    (visibleItems: readonly FeatPickerItem[], context: { searchQuery: string }) => {
      const query = context.searchQuery.trim().toLowerCase()
      if (!query) return [...visibleItems]
      return visibleItems.filter((item) => item.label.toLowerCase().includes(query))
    },
    [],
  )

  return (
    <CatalogEntityPickerSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      items={items}
      getItemKey={(item) => item.featId}
      getItemToolbarLabel={(item) => item.label}
      getItemTab={showsEligibleAll ? featPickerTabForItem : undefined}
      tabs={showsEligibleAll ? FEAT_PICKER_ELIGIBILITY_TABS : undefined}
      recommendationsEnabled={showsEligibleAll}
      defaultTabId="eligible"
      searchPlaceholder="Search feats…"
      noResultsMessage="No feats match your search."
      noItemsMessage="No feats are available for this choice."
      transformVisibleItems={transformVisibleItems}
      expandedItemId={pendingAcquisition?.featId ?? null}
      emptyState={<CatalogPickerResultsState message="No feats are available for this choice." />}
      renderEntityRow={createCatalogEntityRowRenderer({
        buildEntity: (item): EntitySummaryModel => {
          const model: EntitySummaryModel = { heading: item.label }
          const disabledNote = item.state.disabledReasons[0]
          if (disabledNote) {
            model.description = disabledNote
          }
          if (item.state.isRecommended) {
            model.status = [
              {
                kind: 'badge',
                label: 'Recommended',
                appearance: 'soft',
                tone: 'info',
              },
            ]
          }
          return model
        },
        buildTrailing: (item) => {
          const isSelected = selectedIds.includes(item.featId)
          const phase = resolveCatalogPickerRowActionPhase({ isSelected })
          const pending = phase === 'pending'
          const releasing = phase === 'remove'
          const actionLabel = releasing
            ? genericSelection.release
            : replaceMode && selectedIds.length > 0 && !isSelected
              ? 'Replace'
              : genericSelection.acquire
          const inactive = pending || (!releasing && !item.state.canSelect && !isSelected)
          const disabledNote = item.state.disabledReasons[0]

          return {
            kind: 'action',
            label: actionLabel,
            intent: releasing ? 'remove' : 'add',
            onClick: releasing
              ? () => onRelease(item.featId)
              : () => {
                  if (isSelected) return
                  onAcquire(item.featId)
                },
            pendingLabel: isSelected ? releasePendingLabel : acquirePendingLabel,
            loading: pending,
            disabled: inactive,
            entityKey: item.featId,
            tooltip:
              inactive && !pending && disabledNote === PICKER_DISABLED_REASON_SELECTION_FULL
                ? capacityTooltip
                : undefined,
          }
        },
        buildDetails: (item) => {
          if (pendingAcquisition?.featId !== item.featId) return null
          return (
            <FeatConfigInlineEditor
              feat={item.feat}
              onApply={onApplyPendingConfiguration}
              onCancel={onCancelPendingAcquisition}
            />
          )
        },
      })}
    />
  )
}
