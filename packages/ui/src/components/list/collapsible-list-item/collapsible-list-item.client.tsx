'use client'

import * as React from 'react'

import { cn } from '../../../lib/utils'
import { CollapsibleListItemActions } from './collapsible-list-item-actions.client'
import {
  CollapsibleListItemShell,
  type CollapsibleListItemShellPreset,
} from './collapsible-list-item-shell.client'
import type { SemanticSurfaceTone } from '../../field/anatomy/field-surface.variants'
import type { SurfaceConfig } from '../../visual-vocabulary/visual-vocabulary.types'
import {
  CollapsibleListItemCollapseButton,
  CollapsibleListItemDragHandle,
  CollapsibleListItemToolbar,
  type CollapsibleListItemDragHandleProps,
  type CollapsibleListItemToolbarLeadingChromePlacement,
} from './collapsible-list-item-toolbar.client'
import {
  collapsibleListItemBodyClasses,
  resolveCollapsibleListItemDomIds,
  type CollapsibleListItemDensity,
  type CollapsibleListItemLeadingChromeOptions,
  type CollapsibleListItemRowLayout,
} from './collapsible-list-item.variants'
import {
  buildCollapsibleListItemLeadingChrome,
  resolveCollapsibleListItemHeaderActionsPlacement,
  resolveCollapsibleListItemDragHandleProps,
  type CollapsibleListItemDragHandleConfig,
} from './collapsible-list-item-root.lib'

export type { CollapsibleListItemRowLayout } from './collapsible-list-item.variants'

export type { CollapsibleListItemDragHandleConfig } from './collapsible-list-item-root.lib'

export interface CollapsibleListItemProps {
  itemId: string
  titleId?: string
  toolbarAriaLabel: string
  collapsible?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
  /** Uncontrolled initial state when `collapsed` is omitted. Defaults to collapsed. */
  defaultCollapsed?: boolean
  reserveDragHandleSlot?: boolean
  /** Keep the caret column when this row does not render a collapse button. */
  reserveCaretSlot?: boolean
  dragHandleProps?: CollapsibleListItemDragHandleConfig
  preset?: CollapsibleListItemShellPreset
  /** Catalog row layout — `entity-card` drops content inset for embedded entity cards. */
  rowLayout?: CollapsibleListItemRowLayout
  density?: CollapsibleListItemDensity
  surface?: SurfaceConfig
  tone?: SemanticSurfaceTone
  layout?: 'default' | 'compactRow'
  toolbarCompact?: boolean
  /** When `none`, disclosure/drag controls render in entity leading rail instead of toolbar. */
  toolbarLeadingChrome?: CollapsibleListItemToolbarLeadingChromePlacement
  bodyClassName?: string
  dragging?: boolean
  itemPrefix?: string
  className?: string
  header: React.ReactNode
  summary?: React.ReactNode
  body?: React.ReactNode
  bodyId?: string
  actions?: React.ReactNode
}

interface CollapsibleListItemContextValue {
  itemId: string
  titleId: string
  bodyId: string
  toolbarAriaLabel: string
  leadingChrome: CollapsibleListItemLeadingChromeOptions
  collapsible: boolean
  collapsed: boolean
  onToggleCollapse: () => void
  gripVisible: boolean
  dragHandleProps?: CollapsibleListItemDragHandleProps
  preset: CollapsibleListItemShellPreset
  rowLayout: CollapsibleListItemRowLayout
  surface?: SurfaceConfig
  tone?: SemanticSurfaceTone
  layout: 'default' | 'compactRow'
  dragging: boolean
  itemPrefix?: string
  className?: string
}

const CollapsibleListItemContext = React.createContext<CollapsibleListItemContextValue | null>(null)

function useCollapsibleListItemContext(component: string): CollapsibleListItemContextValue {
  const context = React.useContext(CollapsibleListItemContext)
  if (!context) {
    throw new Error(`${component} must be used within CollapsibleListItem.Root`)
  }
  return context
}

function useCollapseState(
  collapsed: boolean | undefined,
  onToggleCollapse: (() => void) | undefined,
  defaultCollapsed = true,
): readonly [boolean, () => void] {
  const [internalCollapsed, setInternalCollapsed] = React.useState(defaultCollapsed)
  const isControlled = collapsed !== undefined

  const resolvedCollapsed = isControlled ? collapsed : internalCollapsed
  const resolvedToggle = React.useCallback(() => {
    if (isControlled) {
      onToggleCollapse?.()
      return
    }

    setInternalCollapsed((current) => !current)
  }, [isControlled, onToggleCollapse])

  return [resolvedCollapsed, resolvedToggle] as const
}

function CollapsibleListItemRoot({
  itemId,
  titleId: titleIdProp,
  toolbarAriaLabel,
  collapsible = false,
  collapsed: collapsedProp,
  onToggleCollapse,
  defaultCollapsed = true,
  reserveDragHandleSlot = false,
  reserveCaretSlot = false,
  dragHandleProps,
  preset = 'default',
  rowLayout = 'default',
  density = 'compact',
  surface,
  tone,
  layout = 'default',
  toolbarCompact = false,
  toolbarLeadingChrome = 'toolbar',
  bodyClassName,
  dragging = false,
  itemPrefix,
  className,
  header,
  summary,
  body,
  bodyId,
  actions,
}: CollapsibleListItemProps) {
  const domIds = resolveCollapsibleListItemDomIds(itemId)
  const titleId = titleIdProp ?? domIds.titleId
  const resolvedBodyId = bodyId ?? domIds.bodyId
  const [collapsed, handleToggleCollapse] = useCollapseState(
    collapsedProp,
    onToggleCollapse,
    defaultCollapsed,
  )
  const gripVisible = Boolean(dragHandleProps)
  const headerActionsPlacement = resolveCollapsibleListItemHeaderActionsPlacement(layout, rowLayout)
  const leadingChrome = buildCollapsibleListItemLeadingChrome(
    reserveDragHandleSlot,
    collapsible,
    reserveCaretSlot,
  )
  const resolvedDragHandleProps = resolveCollapsibleListItemDragHandleProps(
    toolbarAriaLabel,
    dragHandleProps,
  )

  const contextValue = React.useMemo(
    (): CollapsibleListItemContextValue => ({
      itemId,
      titleId,
      bodyId: resolvedBodyId,
      toolbarAriaLabel,
      leadingChrome,
      collapsible,
      collapsed,
      onToggleCollapse: handleToggleCollapse,
      gripVisible,
      dragHandleProps: resolvedDragHandleProps,
      preset,
      rowLayout,
      surface,
      tone,
      layout,
      dragging: dragging || Boolean(dragHandleProps?.isDragging),
      itemPrefix,
      className,
    }),
    [
      itemId,
      titleId,
      resolvedBodyId,
      toolbarAriaLabel,
      leadingChrome,
      collapsible,
      collapsed,
      handleToggleCollapse,
      gripVisible,
      resolvedDragHandleProps,
      preset,
      rowLayout,
      surface,
      tone,
      layout,
      dragging,
      dragHandleProps?.isDragging,
      itemPrefix,
      className,
    ],
  )

  return (
    <CollapsibleListItemContext.Provider value={contextValue}>
      <CollapsibleListItemShell
        titleId={titleId}
        itemPrefix={itemPrefix}
        reserveDragHandleSlot={reserveDragHandleSlot}
        reserveCaretSlot={reserveCaretSlot}
        collapsible={collapsible}
        dragging={contextValue.dragging}
        layout={layout}
        headerActionsPlacement={headerActionsPlacement}
        preset={preset}
        rowLayout={rowLayout}
        density={density}
        surface={surface}
        tone={tone}
        className={className}
        toolbar={
          <CollapsibleListItemToolbar
            titleId={titleId}
            toolbarAriaLabel={toolbarAriaLabel}
            leadingChrome={leadingChrome}
            gripVisible={gripVisible && reserveDragHandleSlot}
            dragHandleProps={resolvedDragHandleProps}
            collapsible={collapsible}
            collapsed={collapsed}
            onToggleCollapse={handleToggleCollapse}
            bodyId={resolvedBodyId}
            compact={toolbarCompact}
            leadingChromePlacement={toolbarLeadingChrome}
            header={header}
            summary={headerActionsPlacement === 'center' ? undefined : summary}
          />
        }
        summary={headerActionsPlacement === 'center' ? summary : undefined}
        body={
          body ? (
            <CollapsibleListItemBody
              bodyId={resolvedBodyId}
              hidden={collapsed}
              className={cn(
                collapsibleListItemBodyClasses({ ...leadingChrome, preset, rowLayout }),
                bodyClassName,
              )}
            >
              {body}
            </CollapsibleListItemBody>
          ) : undefined
        }
        actions={actions}
      />
    </CollapsibleListItemContext.Provider>
  )
}

function CollapsibleListItemCompoundRoot({
  children,
  actions,
  ...props
}: Omit<CollapsibleListItemProps, 'header' | 'summary' | 'body'> & {
  children: React.ReactNode
}) {
  const domIds = resolveCollapsibleListItemDomIds(props.itemId)
  const titleId = props.titleId ?? domIds.titleId
  const resolvedBodyId = props.bodyId ?? domIds.bodyId
  const reserveDragHandleSlot = props.reserveDragHandleSlot ?? false
  const gripVisible = Boolean(props.dragHandleProps)
  const collapsible = props.collapsible ?? false
  const layout = props.layout ?? 'default'
  const rowLayout = props.rowLayout ?? 'default'
  const headerActionsPlacement = resolveCollapsibleListItemHeaderActionsPlacement(layout, rowLayout)
  const [collapsed, handleToggleCollapse] = useCollapseState(
    props.collapsed,
    props.onToggleCollapse,
    props.defaultCollapsed ?? true,
  )

  const contextValue = React.useMemo(
    (): CollapsibleListItemContextValue => ({
      itemId: props.itemId,
      titleId,
      bodyId: resolvedBodyId,
      toolbarAriaLabel: props.toolbarAriaLabel,
      leadingChrome: buildCollapsibleListItemLeadingChrome(
        reserveDragHandleSlot,
        collapsible,
        props.reserveCaretSlot ?? false,
      ),
      collapsible,
      collapsed,
      onToggleCollapse: handleToggleCollapse,
      gripVisible,
      dragHandleProps: resolveCollapsibleListItemDragHandleProps(
        props.toolbarAriaLabel,
        props.dragHandleProps,
      ),
      preset: props.preset ?? 'default',
      rowLayout: props.rowLayout ?? 'default',
      surface: props.surface,
      tone: props.tone,
      layout: props.layout ?? 'default',
      dragging: props.dragging || Boolean(props.dragHandleProps?.isDragging),
      itemPrefix: props.itemPrefix,
      className: props.className,
    }),
    [
      props,
      titleId,
      resolvedBodyId,
      reserveDragHandleSlot,
      gripVisible,
      collapsible,
      collapsed,
      handleToggleCollapse,
    ],
  )

  return (
    <CollapsibleListItemContext.Provider value={contextValue}>
      <CollapsibleListItemShell
        titleId={titleId}
        itemPrefix={props.itemPrefix}
        reserveDragHandleSlot={reserveDragHandleSlot}
        reserveCaretSlot={props.reserveCaretSlot}
        collapsible={collapsible}
        dragging={contextValue.dragging}
        layout={layout}
        headerActionsPlacement={headerActionsPlacement}
        preset={contextValue.preset}
        rowLayout={rowLayout}
        surface={contextValue.surface}
        tone={contextValue.tone}
        className={props.className}
        main={children}
        actions={actions}
      />
    </CollapsibleListItemContext.Provider>
  )
}

function CollapsibleListItemCompoundToolbar({
  header,
  summary,
  compact,
}: {
  header: React.ReactNode
  summary?: React.ReactNode
  compact?: boolean
}) {
  const context = useCollapsibleListItemContext('CollapsibleListItem.Toolbar')

  return (
    <CollapsibleListItemToolbar
      titleId={context.titleId}
      toolbarAriaLabel={context.toolbarAriaLabel}
      leadingChrome={context.leadingChrome}
      gripVisible={context.gripVisible}
      dragHandleProps={context.dragHandleProps}
      collapsible={context.collapsible}
      collapsed={context.collapsed}
      onToggleCollapse={context.onToggleCollapse}
      bodyId={context.bodyId}
      compact={compact}
      header={header}
      summary={summary}
    />
  )
}

function CollapsibleListItemCompoundCollapseButton() {
  return <CollapsibleListItemDisclosureTrigger />
}

/** Composable disclosure trigger for entity leading rails — behavior only, no toolbar placement. */
export function CollapsibleListItemDisclosureTrigger() {
  const context = useCollapsibleListItemContext('CollapsibleListItemDisclosureTrigger')

  if (!context.collapsible) return null

  return (
    <CollapsibleListItemCollapseButton
      collapsed={context.collapsed}
      bodyId={context.bodyId}
      ariaLabel={context.toolbarAriaLabel}
      onToggleCollapse={context.onToggleCollapse}
    />
  )
}

/** Composable drag grip for entity leading rails — behavior only, no toolbar placement. */
export function CollapsibleListItemDragHandleTrigger() {
  const context = useCollapsibleListItemContext('CollapsibleListItemDragHandleTrigger')

  if (!context.gripVisible || !context.dragHandleProps) return null

  return <CollapsibleListItemDragHandle {...context.dragHandleProps} />
}

function CollapsibleListItemCompoundHeader({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const context = useCollapsibleListItemContext('CollapsibleListItem.Header')

  return (
    <div id={context.titleId} className={cn('min-w-0 flex-1', className)}>
      {children}
    </div>
  )
}

function CollapsibleListItemCompoundBody({
  children,
  bodyId,
  hidden,
  className,
}: {
  children: React.ReactNode
  bodyId?: string
  hidden?: boolean
  className?: string
}) {
  const context = useCollapsibleListItemContext('CollapsibleListItem.Body')
  const resolvedBodyId = bodyId ?? context.bodyId
  const isHidden = hidden ?? context.collapsed

  return (
    <CollapsibleListItemBody
      bodyId={resolvedBodyId}
      hidden={isHidden}
      className={cn(
        collapsibleListItemBodyClasses({
          ...context.leadingChrome,
          preset: context.preset,
          rowLayout: context.rowLayout,
        }),
        className,
      )}
    >
      {children}
    </CollapsibleListItemBody>
  )
}

export interface CollapsibleListItemBodyProps {
  bodyId: string
  hidden?: boolean
  className?: string
  children: React.ReactNode
}

export function CollapsibleListItemBody({
  bodyId,
  hidden = false,
  className,
  children,
}: CollapsibleListItemBodyProps) {
  return (
    <div
      id={bodyId}
      hidden={hidden || undefined}
      className={cn(className)}
      aria-hidden={hidden || undefined}
    >
      {children}
    </div>
  )
}

function CollapsibleListItemCompoundActions({
  children,
  compact,
  embedded,
  className,
}: {
  children: React.ReactNode
  compact?: boolean
  embedded?: boolean
  className?: string
}) {
  return (
    <CollapsibleListItemActions compact={compact} embedded={embedded} className={className}>
      {children}
    </CollapsibleListItemActions>
  )
}

/** Orchestrator for one collapsible list row — shell, toolbar, optional body, and actions rail. */
export function CollapsibleListItem(props: CollapsibleListItemProps) {
  return <CollapsibleListItemRoot {...props} />
}

CollapsibleListItem.Root = CollapsibleListItemCompoundRoot
CollapsibleListItem.Toolbar = CollapsibleListItemCompoundToolbar
CollapsibleListItem.CollapseButton = CollapsibleListItemCompoundCollapseButton
CollapsibleListItem.DisclosureTrigger = CollapsibleListItemDisclosureTrigger
CollapsibleListItem.DragHandleTrigger = CollapsibleListItemDragHandleTrigger
CollapsibleListItem.Header = CollapsibleListItemCompoundHeader
CollapsibleListItem.Body = CollapsibleListItemCompoundBody
CollapsibleListItem.Actions = CollapsibleListItemCompoundActions
CollapsibleListItem.Shell = CollapsibleListItemShell
CollapsibleListItem.DragHandle = CollapsibleListItemDragHandle
CollapsibleListItem.CollapseButtonPrimitive = CollapsibleListItemCollapseButton

export { collapsibleListItemBodyClasses }
