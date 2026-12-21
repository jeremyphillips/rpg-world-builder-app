import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { getErrorMessage, type Location, type LocationKind } from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'
import { ActionButton, Text, toast } from '@rpg/ui'

import { DetailEntityRow } from '../../../lib/detail/row/entity/detail-entity-row'
import type { EntityAnatomyTrailing } from '../../../lib/entity/anatomy/entity-anatomy-trailing.types'
import { DetailEntityRowActions } from '../../../lib/detail/row/entity/detail-entity-row-actions'
import {
  detailEntityRowDisclosurePreviewRowVariants,
  resolveDetailEntityRowDisclosurePreviewRowEdge,
} from '../../../lib/detail/row/entity/detail-entity-row.variants'
import { DetailCollectionGroup } from '../../../lib/detail/collection/group/detail-collection-group'
import { DetailCollectionPanel } from '../../../lib/detail/collection/panel/detail-collection-panel'
import { DetailCollectionRowList } from '../../../lib/detail/collection/row-list/detail-collection-row-list'
import {
  DetailOverflowMenu,
  type DetailOverflowAction,
} from '../../../lib/detail/detail-overflow-menu'
import {
  detailOverflowMoveAction,
  detailOverflowViewAction,
} from '../../../lib/detail/detail-overflow-actions'
import type {
  LocationChildItem,
  LocationChildrenViewModel,
  LocationStructureRowVm,
} from '../../lib/location-display'
import {
  resolveLocationAuthoringType,
  type LocationAuthoringType,
} from '../../lib/location-authoring-type'
import {
  applyLocationParentReplacement,
  hasLocationParentReplacementContextMismatch,
  invalidateLocationParentReplacementQueries,
} from '../../lib/hierarchy/location-parent-replacement'
import {
  LOCATION_PARENT_MOVE_ACTION_LABELS,
  LOCATION_PARENT_REPLACEMENT_DRAWER,
} from '../../lib/hierarchy/location-parent-replacement-surface-copy'
import type { LocationCreateIntent } from '../../lib/create/session/location-create-session'
import {
  childAuthoringTypesForParentKind,
  formatLocationAuthoringTypeAddHeading,
} from '../../lib/create/location-create-shortcuts'
import { resolveStructureChildAuthoringOptions } from '../../lib/location-structure.lib'
import { LocationAddChildMenu } from './location-add-child-menu'
import { LocationCreateModal } from '../create/location-create-modal'
import { LocationParentReplacementDrawer } from './location-parent-replacement-drawer'

export type LocationChildrenSectionProps = {
  childrenViewModel: LocationChildrenViewModel
  canManage?: boolean
  parentLocationId: string
  parentKind: LocationKind
  parentAuthoringType: LocationAuthoringType
  campaignId: string
  campaignLocations: readonly Location[]
}

function resolveRowParentAuthoringType(
  row: LocationStructureRowVm,
  campaignLocations: readonly Location[],
): LocationAuthoringType {
  const entity = campaignLocations.find((location) => location.id === row.item.id)
  return entity
    ? resolveLocationAuthoringType(entity)
    : resolveLocationAuthoringType({ kind: row.kind })
}

function buildChildRowActions(
  item: LocationChildItem,
  canManage: boolean,
  onMove: (childId: string) => void,
  onView: (href: string) => void,
): DetailOverflowAction[] {
  return canManage
    ? [
        detailOverflowViewAction(LOCATION_PARENT_MOVE_ACTION_LABELS.viewLocation, () =>
          onView(item.href),
        ),
        detailOverflowMoveAction(LOCATION_PARENT_MOVE_ACTION_LABELS.moveLocation, () =>
          onMove(item.id),
        ),
      ]
    : []
}

import type { ReactElement } from 'react'

function detailEntityRowUtilityTrailing(
  content: ReactElement | undefined,
): EntityAnatomyTrailing | undefined {
  return content ? { kind: 'utility', content } : undefined
}

function resolveStructureRowClassification(row: LocationStructureRowVm): string {
  const parts = [row.item.summaryLine]
  if (row.countPhrase) {
    parts.push(row.countPhrase)
  }
  return joinInlineMetadata(parts)
}

function resolveExpandableRowEndSlot({
  row,
  canManage,
  actions,
  campaignLocations,
  onSelectAuthoringType,
}: {
  row: LocationStructureRowVm
  canManage: boolean
  actions: readonly DetailOverflowAction[]
  campaignLocations: readonly Location[]
  onSelectAuthoringType: (authoringType: LocationAuthoringType, parentLocationId: string) => void
}) {
  const canAddChild =
    canManage && row.canAddChildren && childAuthoringTypesForParentKind(row.kind).length > 0

  const addMenu = canAddChild ? (
    <LocationAddChildMenu
      appearance="icon"
      parentKind={row.kind}
      parentAuthoringType={resolveRowParentAuthoringType(row, campaignLocations)}
      triggerLabel={`Add location to ${row.item.name}`}
      menuHeading={`Add to ${row.item.name}`}
      onSelectAuthoringType={(authoringType) => onSelectAuthoringType(authoringType, row.item.id)}
    />
  ) : null
  const overflow =
    canManage && actions.length > 0 ? (
      <DetailOverflowMenu
        actions={actions}
        triggerSize="icon-xs"
        triggerLabel={`Actions for ${row.item.name}`}
      />
    ) : null

  if (addMenu && overflow) {
    return (
      <DetailEntityRowActions>
        {addMenu}
        {overflow}
      </DetailEntityRowActions>
    )
  }

  return addMenu ?? overflow ?? undefined
}

function LocationStructurePreviewChildRows({
  rows,
  inset,
}: {
  rows: readonly LocationStructureRowVm[]
  inset: 'self' | 'parent'
}) {
  return (
    <DetailCollectionRowList separator="structural">
      {rows.map((child, childIndex) => (
        <DetailEntityRow
          key={child.item.id}
          heading={child.item.name}
          headingHref={child.item.href}
          classification={resolveStructureRowClassification(child)}
          inset={inset}
          className={detailEntityRowDisclosurePreviewRowVariants({
            edge: resolveDetailEntityRowDisclosurePreviewRowEdge(childIndex, rows.length),
          })}
        />
      ))}
    </DetailCollectionRowList>
  )
}

function resolveStructureRowNestedContent({
  row,
  canManage,
  campaignLocations,
  onMove,
  onView,
  onSelectAuthoringType,
  inset,
}: {
  row: LocationStructureRowVm
  canManage: boolean
  campaignLocations: readonly Location[]
  onMove: (childId: string) => void
  onView: (href: string) => void
  onSelectAuthoringType: (authoringType: LocationAuthoringType, parentLocationId: string) => void
  inset: 'self' | 'parent'
}): React.ReactNode {
  if (row.children.length === 0) return null

  if (row.disclosure) {
    return (
      <LocationStructureRows
        rows={row.children}
        canManage={canManage}
        campaignLocations={campaignLocations}
        onMove={onMove}
        onView={onView}
        onSelectAuthoringType={onSelectAuthoringType}
        inset={inset}
      />
    )
  }

  return <LocationStructurePreviewChildRows rows={row.children} inset={inset} />
}

function resolveStructureRowDisclosure(
  row: LocationStructureRowVm,
  nestedContent: React.ReactNode,
) {
  if (row.disclosure && nestedContent) {
    return {
      mode: 'expandable' as const,
      label: `locations in ${row.item.name}`,
      content: nestedContent,
    }
  }

  if (row.canAddChildren) {
    return { mode: 'reserved' as const }
  }

  return undefined
}

function resolveStructureRowEndSlot({
  row,
  canManage,
  actions,
  campaignLocations,
  onSelectAuthoringType,
}: {
  row: LocationStructureRowVm
  canManage: boolean
  actions: readonly DetailOverflowAction[]
  campaignLocations: readonly Location[]
  onSelectAuthoringType: (authoringType: LocationAuthoringType, parentLocationId: string) => void
}) {
  if (row.canAddChildren) {
    return resolveExpandableRowEndSlot({
      row,
      canManage,
      actions,
      campaignLocations,
      onSelectAuthoringType,
    })
  }

  if (canManage && actions.length > 0) {
    return (
      <DetailOverflowMenu
        actions={actions}
        triggerSize="icon-xs"
        triggerLabel={`Actions for ${row.item.name}`}
      />
    )
  }

  return undefined
}

function isStructurePreviewLeaf(row: LocationStructureRowVm): boolean {
  return !row.disclosure && row.children.length === 0 && !row.canAddChildren
}

function structureListHasExpandableCaret(rows: readonly LocationStructureRowVm[]): boolean {
  return rows.some((row) => row.disclosure && row.children.length > 0)
}

function LocationStructureRow({
  row,
  index,
  rowCount,
  canManage,
  campaignLocations,
  onMove,
  onView,
  onSelectAuthoringType,
  inset,
  reserveDisclosureGutter,
}: {
  row: LocationStructureRowVm
  index: number
  rowCount: number
  canManage: boolean
  campaignLocations: readonly Location[]
  onMove: (childId: string) => void
  onView: (href: string) => void
  onSelectAuthoringType: (authoringType: LocationAuthoringType, parentLocationId: string) => void
  inset: 'self' | 'parent'
  reserveDisclosureGutter: boolean
}) {
  const actions = buildChildRowActions(row.item, canManage, onMove, onView)
  const previewClassName = detailEntityRowDisclosurePreviewRowVariants({
    edge: resolveDetailEntityRowDisclosurePreviewRowEdge(index, rowCount),
  })

  if (isStructurePreviewLeaf(row)) {
    return (
      <DetailEntityRow
        heading={row.item.name}
        headingHref={row.item.href}
        classification={resolveStructureRowClassification(row)}
        inset={inset}
        disclosure={reserveDisclosureGutter ? { mode: 'reserved' } : undefined}
        className={previewClassName}
      />
    )
  }

  const nestedContent = resolveStructureRowNestedContent({
    row,
    canManage,
    campaignLocations,
    onMove,
    onView,
    onSelectAuthoringType,
    inset,
  })

  return (
    <DetailEntityRow
      heading={row.item.name}
      headingHref={row.item.href}
      classification={resolveStructureRowClassification(row)}
      inset={inset}
      disclosure={resolveStructureRowDisclosure(row, nestedContent)}
      trailing={detailEntityRowUtilityTrailing(
        resolveStructureRowEndSlot({
          row,
          canManage,
          actions,
          campaignLocations,
          onSelectAuthoringType,
        }),
      )}
      className={!row.disclosure && !row.canAddChildren ? previewClassName : undefined}
    />
  )
}

function LocationStructureRows({
  rows,
  canManage,
  campaignLocations,
  onMove,
  onView,
  onSelectAuthoringType,
  inset = 'parent',
}: {
  rows: readonly LocationStructureRowVm[]
  canManage: boolean
  campaignLocations: readonly Location[]
  onMove: (childId: string) => void
  onView: (href: string) => void
  onSelectAuthoringType: (authoringType: LocationAuthoringType, parentLocationId: string) => void
  inset?: 'self' | 'parent'
}) {
  const reserveDisclosureGutter = structureListHasExpandableCaret(rows)

  return (
    <DetailCollectionRowList separator="structural">
      {rows.map((row, index) => (
        <LocationStructureRow
          key={row.item.id}
          row={row}
          index={index}
          rowCount={rows.length}
          canManage={canManage}
          campaignLocations={campaignLocations}
          onMove={onMove}
          onView={onView}
          onSelectAuthoringType={onSelectAuthoringType}
          inset={inset}
          reserveDisclosureGutter={reserveDisclosureGutter}
        />
      ))}
    </DetailCollectionRowList>
  )
}

function LocationChildRows({
  items,
  canManage,
  onMove,
  onView,
  inset = 'self',
}: {
  items: LocationChildrenViewModel['items']
  canManage: boolean
  onMove: (childId: string) => void
  onView: (href: string) => void
  inset?: 'self' | 'parent'
}) {
  return (
    <DetailCollectionRowList separator="structural">
      {items.map((item) => {
        const actions = buildChildRowActions(item, canManage, onMove, onView)

        return (
          <DetailEntityRow
            key={item.id}
            heading={item.name}
            headingHref={item.href}
            classification={item.summaryLine}
            inset={inset}
            trailing={detailEntityRowUtilityTrailing(
              canManage ? (
                <DetailOverflowMenu
                  actions={actions}
                  triggerSize="icon-xs"
                  triggerLabel={`Actions for ${item.name}`}
                />
              ) : undefined,
            )}
          />
        )
      })}
    </DetailCollectionRowList>
  )
}

type LocationStructureGroupsProps = {
  groups: NonNullable<LocationChildrenViewModel['groups']>
  parentKind: LocationKind
  parentAuthoringType: LocationAuthoringType
  canManage: boolean
  onSelectAuthoringType: (
    authoringType: LocationAuthoringType,
    fixedParentLocationId?: string,
  ) => void
  onMove: (childId: string) => void
  onView: (href: string) => void
}

function LocationStructureGroups({
  groups,
  parentKind,
  parentAuthoringType,
  canManage,
  onSelectAuthoringType,
  onMove,
  onView,
  campaignLocations,
}: LocationStructureGroupsProps & { campaignLocations: readonly Location[] }) {
  const structureAuthoring = resolveStructureChildAuthoringOptions(
    parentKind,
    childAuthoringTypesForParentKind(parentKind),
  )
  const canAddStructural = Boolean(canManage && structureAuthoring.structural)
  const canAddDirectLocation = canManage && structureAuthoring.direct.length > 0

  const resolveGroupEndSlot = (group: (typeof groups)[number]) => {
    if (
      group.structuralAuthoringType &&
      canAddStructural &&
      structureAuthoring.structural === group.structuralAuthoringType
    ) {
      return (
        <ActionButton
          action="add"
          variant="text"
          size="sm"
          onClick={() => onSelectAuthoringType(group.structuralAuthoringType!)}
        >
          {formatLocationAuthoringTypeAddHeading(group.structuralAuthoringType, { parentKind })}
        </ActionButton>
      )
    }

    if (group.id === 'directLocations' && canAddDirectLocation) {
      return (
        <LocationAddChildMenu
          appearance="group"
          parentKind={parentKind}
          parentAuthoringType={parentAuthoringType}
          allowedAuthoringTypes={structureAuthoring.direct}
          onSelectAuthoringType={onSelectAuthoringType}
        />
      )
    }

    return undefined
  }

  return (
    <>
      {groups.map((group) => (
        <DetailCollectionGroup
          key={group.id}
          label={group.label}
          action={resolveGroupEndSlot(group)}
        >
          {group.expandableItems && group.expandableItems.length > 0 ? (
            <LocationStructureRows
              rows={group.expandableItems}
              canManage={canManage}
              campaignLocations={campaignLocations}
              onMove={onMove}
              onView={onView}
              onSelectAuthoringType={onSelectAuthoringType}
              inset="parent"
            />
          ) : group.items.length === 0 ? (
            <Text variant="supporting" className="pt-1">
              {group.emptyText}
            </Text>
          ) : (
            <LocationChildRows
              items={group.items}
              canManage={canManage}
              onMove={onMove}
              onView={onView}
              inset="parent"
            />
          )}
        </DetailCollectionGroup>
      ))}
    </>
  )
}

export function LocationChildrenSection({
  childrenViewModel,
  canManage = false,
  parentLocationId,
  parentKind,
  parentAuthoringType,
  campaignId,
  campaignLocations,
}: LocationChildrenSectionProps) {
  const { heading, helper, items, groups, emptyText } = childrenViewModel
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [moveSubject, setMoveSubject] = React.useState<Location | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [createIntent, setCreateIntent] = React.useState<LocationCreateIntent | null>(null)

  const refreshContainedLocations = React.useCallback(() => {
    invalidateLocationParentReplacementQueries(queryClient, campaignId)
    toast.warning(LOCATION_PARENT_REPLACEMENT_DRAWER.mismatchToast)
  }, [campaignId, queryClient])

  const openMoveDrawer = (childId: string) => {
    const subject = campaignLocations.find((location) => location.id === childId)
    if (!subject) {
      refreshContainedLocations()
      return
    }

    if (
      hasLocationParentReplacementContextMismatch({
        subject,
        expectedParentLocationId: parentLocationId,
      })
    ) {
      refreshContainedLocations()
      return
    }

    setMoveSubject(subject)
  }

  const handleMoveSubmit = async (newParentLocationId: string) => {
    if (!moveSubject) return

    const latestSubject = campaignLocations.find((location) => location.id === moveSubject.id)
    if (
      !latestSubject ||
      hasLocationParentReplacementContextMismatch({
        subject: latestSubject,
        expectedParentLocationId: parentLocationId,
      })
    ) {
      refreshContainedLocations()
      setMoveSubject(null)
      return
    }

    setIsSubmitting(true)
    try {
      await applyLocationParentReplacement({
        campaignId,
        subjectId: latestSubject.id,
        subjectKind: latestSubject.kind,
        newParentLocationId,
      })
      invalidateLocationParentReplacementQueries(queryClient, campaignId)
      setMoveSubject(null)
    } catch (err) {
      toast.error(getErrorMessage(err, LOCATION_PARENT_REPLACEMENT_DRAWER.submitFailedFallback))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSelectAuthoringType = (
    authoringType: LocationAuthoringType,
    fixedParentLocationId: string = parentLocationId,
  ) => {
    setCreateIntent({
      authoringType,
      parentLocationId: fixedParentLocationId,
      parentKind:
        fixedParentLocationId === parentLocationId
          ? parentKind
          : campaignLocations.find((location) => location.id === fixedParentLocationId)?.kind,
    })
  }

  const hasFlatContent = items.length > 0

  return (
    <>
      <DetailCollectionPanel
        heading={heading}
        headingId="location-children-heading"
        helper={helper}
        action={
          !groups && canManage ? (
            <LocationAddChildMenu
              parentKind={parentKind}
              parentAuthoringType={parentAuthoringType}
              onSelectAuthoringType={handleSelectAuthoringType}
            />
          ) : undefined
        }
      >
        {groups ? (
          <LocationStructureGroups
            groups={groups}
            parentKind={parentKind}
            parentAuthoringType={parentAuthoringType}
            canManage={canManage}
            campaignLocations={campaignLocations}
            onSelectAuthoringType={handleSelectAuthoringType}
            onMove={openMoveDrawer}
            onView={(href) => navigate(href)}
          />
        ) : !hasFlatContent ? (
          <Text variant="supporting" className="px-4 pb-2 pt-1">
            {emptyText}
          </Text>
        ) : (
          <LocationChildRows
            items={items}
            canManage={canManage}
            onMove={openMoveDrawer}
            onView={(href) => navigate(href)}
          />
        )}
      </DetailCollectionPanel>

      {createIntent ? (
        <LocationCreateModal
          open
          onOpenChange={(open) => {
            if (!open) setCreateIntent(null)
          }}
          intent={createIntent}
          campaignId={campaignId}
        />
      ) : null}

      {moveSubject ? (
        <LocationParentReplacementDrawer
          open
          onOpenChange={(open) => {
            if (!open) setMoveSubject(null)
          }}
          subject={moveSubject}
          campaignLocations={campaignLocations}
          surface="move"
          expectedParentLocationId={parentLocationId}
          isSubmitting={isSubmitting}
          onSubmit={handleMoveSubmit}
        />
      ) : null}
    </>
  )
}
