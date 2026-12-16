'use client'

import * as React from 'react'

import { cn } from '../../../lib/utils'
import {
  DEFAULT_ARRAY_ITEM_SURFACE,
  resolveFieldContainerChromeClasses,
  type SemanticSurfaceTone,
} from '../../field/anatomy/field-surface.variants'
import type { SurfaceConfig } from '../../visual-vocabulary/visual-vocabulary.types'
import {
  COLLAPSIBLE_LIST_ITEM_BLOCK_CLASS,
  resolveCollapsibleListItemLeadingChrome,
} from './collapsible-list-item-leading-chrome.lib'
import { CollapsibleListItemShellContent } from './collapsible-list-item-shell-content.client'
import {
  resolveCollapsibleListItemHeaderActionsPaddingClasses,
  resolveCollapsibleListItemShellLayout,
} from './collapsible-list-item-shell-layout.lib'
import {
  collapsibleListItemDraggingClasses,
  collapsibleListItemShellVariants,
  type CollapsibleListItemDensity,
  type CollapsibleListItemLeadingChromeOptions,
  type CollapsibleListItemRowLayout,
  type CollapsibleListItemShellPreset,
} from './collapsible-list-item.variants'

export type {
  CollapsibleListItemShellPreset,
  CollapsibleListItemRowLayout,
  CollapsibleListItemDensity,
} from './collapsible-list-item.variants'

import type { CollapsibleListItemHeaderActionsPlacement } from './collapsible-list-item-root.lib'

export interface CollapsibleListItemShellProps extends CollapsibleListItemLeadingChromeOptions {
  titleId: string
  itemPrefix?: string
  dragging?: boolean
  layout?: 'default' | 'compactRow'
  headerActionsPlacement: CollapsibleListItemHeaderActionsPlacement
  /** Non-form shell presets — bypass surface/tone axes. */
  preset?: CollapsibleListItemShellPreset
  /** Catalog row layout — `entity-card` drops content inset for embedded entity cards. */
  rowLayout?: CollapsibleListItemRowLayout
  density?: CollapsibleListItemDensity
  surface?: SurfaceConfig
  tone?: SemanticSurfaceTone
  className?: string
  toolbar?: React.ReactNode
  body?: React.ReactNode
  summary?: React.ReactNode
  main?: React.ReactNode
  actions?: React.ReactNode
}

function isDefaultShellSurface(surface: SurfaceConfig | undefined): boolean {
  if (surface === undefined) return true
  return (
    (surface.emphasis === undefined || surface.emphasis === 'subtle') &&
    (surface.elevation === undefined || surface.elevation === 'flat')
  )
}

function resolveShellChromeClasses({
  preset = 'default',
  surface,
  tone,
}: Pick<CollapsibleListItemShellProps, 'preset' | 'surface' | 'tone'>): string {
  if (preset === 'catalog') {
    return ''
  }
  if (preset === 'default' && tone === undefined && isDefaultShellSurface(surface)) {
    return 'ui-border--default'
  }
  return resolveFieldContainerChromeClasses(
    { surface: surface ?? DEFAULT_ARRAY_ITEM_SURFACE, tone },
    { surface: DEFAULT_ARRAY_ITEM_SURFACE },
  )
}

/** Grid shell — toolbar row + optional body + trailing actions rail. */
export function CollapsibleListItemShell({
  titleId,
  itemPrefix,
  reserveDragHandleSlot,
  reserveCaretSlot,
  collapsible,
  dragging = false,
  layout = 'default',
  headerActionsPlacement,
  preset = 'default',
  rowLayout = 'default',
  density = 'compact',
  surface,
  tone,
  className,
  toolbar,
  body,
  summary,
  main,
  actions,
}: CollapsibleListItemShellProps) {
  const leadingChrome: CollapsibleListItemLeadingChromeOptions = {
    reserveDragHandleSlot,
    reserveCaretSlot,
    collapsible,
  }

  const leadingChromeModifiers =
    rowLayout === 'entity-card'
      ? undefined
      : resolveCollapsibleListItemLeadingChrome(leadingChrome).shellModifierClasses

  const shellLayout = resolveCollapsibleListItemShellLayout({
    layout,
    headerActionsPlacement,
    rowLayout,
  })
  const resolvedToolbar = toolbar ?? main
  const resolvedBody = toolbar !== undefined ? body : undefined
  const chromeClasses =
    rowLayout === 'entity-card' ? '' : resolveShellChromeClasses({ preset, surface, tone })
  const headerActionsPaddingClasses = resolveCollapsibleListItemHeaderActionsPaddingClasses(
    shellLayout,
    collapsible,
    preset,
    resolvedBody != null,
  )

  return (
    <div
      role="group"
      aria-labelledby={titleId}
      data-array-item-prefix={itemPrefix}
      className={cn(
        COLLAPSIBLE_LIST_ITEM_BLOCK_CLASS,
        collapsibleListItemShellVariants({
          layout: shellLayout,
          preset: rowLayout === 'entity-card' ? 'none' : preset,
        }),
        leadingChromeModifiers,
        headerActionsPaddingClasses,
        chromeClasses,
        dragging && collapsibleListItemDraggingClasses,
        className,
      )}
    >
      <CollapsibleListItemShellContent
        layout={layout}
        headerActionsPlacement={headerActionsPlacement}
        rowLayout={rowLayout}
        density={density}
        leadingChrome={leadingChrome}
        toolbar={resolvedToolbar}
        body={resolvedBody}
        summary={summary}
        actions={actions}
      />
    </div>
  )
}
