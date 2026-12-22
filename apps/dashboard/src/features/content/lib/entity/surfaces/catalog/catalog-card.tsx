import type { ReactNode } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardFooter,
  resolveSurfaceActionButtonSize,
  CollapsibleListItem,
  SelectionTarget,
  SelectionTargetRadio,
  useRadioGroupItemSelected,
} from '@rpg/ui'

import { EntityAnatomyHost } from '../../anatomy/entity-anatomy'
import type { EntitySummaryStatusBadge } from '../../summary/entity-summary-status.types'
import type {
  EntityAnatomyTrailing,
  EntityAnatomyTrailingAction,
} from '../../anatomy/entity-anatomy-trailing.types'
import { resolveEntitySurfaceEdges } from '../../anatomy/entity-surface-edges.lib'
import type { EntitySummaryModel } from '../../summary/entity-summary.types'
import { entityCardBodyClassName } from '../cards/content/entity-card-body-class-name.lib'
import { EntityCardContent } from '../cards/content/entity-card-content'
import { EntityCardFrame } from '../cards/content/entity-card-frame'
import { DisclosureEntityCardHeader } from '../cards/disclosure/disclosure-entity-card-header'

type CatalogCardBaseProps = {
  toolbarLabel: string
  domIds: { itemId: string; titleId: string; bodyId: string }
  collapsible?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
  summary?: ReactNode
  details?: ReactNode
  entity: EntitySummaryModel
}

type CatalogAction = Pick<EntityAnatomyTrailingAction, 'label' | 'onClick' | 'disabled'> &
  Required<Pick<EntityAnatomyTrailingAction, 'ariaLabel'>>

type StackedCatalogProps = {
  layout: 'stacked'
  entity: Omit<EntitySummaryModel, 'media' | 'selectionState'> & {
    media?: never
    selectionState?: never
  }
  leadMedia?: ReactNode
  detailsAction: CatalogAction
  selection?: never
  trailing?: never
  href?: never
  link?: never
} & { [K in Exclude<keyof CatalogCardBaseProps, 'entity'>]?: never } & (
    | { selectAction: CatalogAction; currentStatus?: never }
    | { currentStatus: EntitySummaryStatusBadge; selectAction?: never }
  )

type CatalogRowProps = CatalogCardBaseProps & {
  layout?: 'row'
  leadMedia?: never
  detailsAction?: never
  selectAction?: never
  currentStatus?: never
} & (
    | { selection?: undefined; trailing?: EntityAnatomyTrailing }
    | { selection: { value: string; disabled?: boolean }; trailing?: never }
  )

export type CatalogCardProps = CatalogRowProps | StackedCatalogProps

const CATALOG_CARD_DENSITY = 'compact' as const

function CatalogCardSelectionBody({
  toolbarLabel,
  domIds,
  summary,
  entity,
  selection,
}: {
  toolbarLabel: string
  domIds: CatalogCardBaseProps['domIds']
  summary?: ReactNode
  entity: EntitySummaryModel
  selection: { value: string; disabled?: boolean }
}) {
  const disabled = selection.disabled ?? false
  const selected = useRadioGroupItemSelected(selection.value)
  const radioId = `${domIds.itemId}-radio`

  return (
    <EntityCardFrame
      density={CATALOG_CARD_DENSITY}
      interactive={!disabled}
      selected={selected}
      disabled={disabled}
      edges={resolveEntitySurfaceEdges({ leadingUtilityCount: 1 })}
      leadingUtilityCount={1}
    >
      <SelectionTarget htmlFor={radioId}>
        <EntityCardContent>
          <EntityAnatomyHost
            entity={entity}
            density={CATALOG_CARD_DENSITY}
            leading={{
              kind: 'selection',
              content: (
                <SelectionTargetRadio
                  id={radioId}
                  value={selection.value}
                  disabled={disabled}
                  aria-label={toolbarLabel}
                  aria-describedby={domIds.titleId}
                />
              ),
            }}
          />
        </EntityCardContent>
      </SelectionTarget>
      {summary}
    </EntityCardFrame>
  )
}

function CatalogCardFlatBody({
  entity,
  trailing,
  summary,
}: {
  entity: EntitySummaryModel
  trailing?: EntityAnatomyTrailing
  summary?: ReactNode
}) {
  return (
    <EntityCardFrame
      density={CATALOG_CARD_DENSITY}
      edges={resolveEntitySurfaceEdges({ leadingUtilityCount: 0, trailing })}
      leadingUtilityCount={0}
    >
      <EntityCardContent>
        <EntityAnatomyHost entity={entity} trailing={trailing} density={CATALOG_CARD_DENSITY} />
      </EntityCardContent>
      {summary}
    </EntityCardFrame>
  )
}

/**
 * Disclosure catalog rows stay on CollapsibleListItem — not EntityCard disclosure.
 * Body wash, domIds, and picker summary stacking differ from EntityCardDisclosureRenderer;
 * keep this shell catalog-local rather than a shared cross-surface composer.
 */
function CatalogCardDisclosureBody({
  toolbarLabel,
  domIds,
  collapsed,
  onToggleCollapse,
  summary,
  details,
  entity,
  trailing,
}: {
  toolbarLabel: string
  domIds: CatalogCardBaseProps['domIds']
  collapsed?: boolean
  onToggleCollapse?: () => void
  summary?: ReactNode
  details?: ReactNode
  entity: EntitySummaryModel
  trailing?: EntityAnatomyTrailing
}) {
  const leadingUtilityCount = 1

  return (
    <EntityCardFrame
      density={CATALOG_CARD_DENSITY}
      edges={resolveEntitySurfaceEdges({ leadingUtilityCount, trailing })}
      leadingUtilityCount={leadingUtilityCount}
    >
      <CollapsibleListItem
        itemId={domIds.itemId}
        titleId={domIds.titleId}
        bodyId={domIds.bodyId}
        toolbarAriaLabel={toolbarLabel}
        rowLayout="entity-card"
        density={CATALOG_CARD_DENSITY}
        toolbarCompact
        toolbarLeadingChrome="none"
        collapsible
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        reserveDragHandleSlot={false}
        bodyClassName={entityCardBodyClassName('catalog')}
        header={
          <EntityCardContent>
            <DisclosureEntityCardHeader
              entity={entity}
              trailing={trailing}
              density={CATALOG_CARD_DENSITY}
            />
          </EntityCardContent>
        }
        summary={summary}
        body={details}
      />
    </EntityCardFrame>
  )
}

function StackedCatalogBody({
  entity,
  leadMedia,
  detailsAction,
  selectAction,
  currentStatus,
}: StackedCatalogProps) {
  const size = resolveSurfaceActionButtonSize(CATALOG_CARD_DENSITY)
  const identity = currentStatus
    ? { ...entity, status: [...(entity.status ?? []), currentStatus] }
    : entity
  return (
    <Card density={CATALOG_CARD_DENSITY} stretch leadMedia={leadMedia}>
      <CardContent>
        <EntityAnatomyHost entity={identity} density={CATALOG_CARD_DENSITY} descriptionWrap />
      </CardContent>
      <CardFooter>
        <Button
          type="button"
          variant="ghost"
          size={size}
          aria-label={detailsAction.ariaLabel}
          disabled={detailsAction.disabled}
          onClick={detailsAction.onClick}
        >
          {detailsAction.label}
        </Button>
        {selectAction && (
          <Button
            type="button"
            variant="outline"
            size={size}
            aria-label={selectAction.ariaLabel}
            disabled={selectAction.disabled}
            onClick={selectAction.onClick}
          >
            {selectAction.label}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

/** Rows use EntityCardFrame. Stacked options use Card for full-width media and aligned actions. */
export function CatalogCard(props: CatalogCardProps) {
  if (props.layout === 'stacked') return <StackedCatalogBody {...props} />

  const {
    toolbarLabel,
    domIds,
    collapsible = false,
    collapsed,
    onToggleCollapse,
    summary,
    details,
    entity,
  } = props

  if (props.selection && !collapsible) {
    return (
      <CatalogCardSelectionBody
        toolbarLabel={toolbarLabel}
        domIds={domIds}
        summary={summary}
        entity={entity}
        selection={props.selection}
      />
    )
  }

  const trailing = 'trailing' in props ? props.trailing : undefined

  if (!collapsible) {
    return <CatalogCardFlatBody entity={entity} trailing={trailing} summary={summary} />
  }

  return (
    <CatalogCardDisclosureBody
      toolbarLabel={toolbarLabel}
      domIds={domIds}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      summary={summary}
      details={details}
      entity={entity}
      trailing={trailing}
    />
  )
}
