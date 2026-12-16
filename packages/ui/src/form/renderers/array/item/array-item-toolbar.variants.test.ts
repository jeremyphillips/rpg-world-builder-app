import { describe, expect, it } from 'vitest'

import { collapsibleListItemBodyClasses } from '../../../../components/list/collapsible-list-item/collapsible-list-item.variants'
import {
  arrayItemActionsRailClasses,
  arrayItemCompactRowClasses,
  arrayItemCompactActionsClasses,
  arrayItemCompactGripClasses,
  arrayItemDragHandleClasses,
  arrayItemHeaderSummaryClasses,
  arrayItemHeaderTitleClasses,
  arrayItemMainClasses,
  arrayItemRemoveButtonClasses,
  arrayItemShellClasses,
  arrayItemShellVariants,
  arrayItemToolbarContentClasses,
  arrayItemToolbarRowClasses,
  buildArrayItemCompactRowGridTemplate,
} from './array-item-toolbar.variants'
import { resolveFieldContainerChromeClasses } from '../../../../components/field/anatomy/field-surface.variants'

describe('array item shell variants', () => {
  it('uses leading-snug on truncated header copy so descenders are not clipped', () => {
    expect(arrayItemHeaderTitleClasses).toContain('leading-snug')
    expect(arrayItemHeaderTitleClasses).not.toContain('leading-none')
    expect(arrayItemHeaderSummaryClasses).toContain('leading-snug')
    expect(arrayItemHeaderSummaryClasses).not.toContain('leading-none')
  })

  it('uses a two-column grid with top-aligned actions and shell padding', () => {
    expect(arrayItemShellClasses).toContain('ui-collapsible-list-item--actions-rail')
    expect(arrayItemShellClasses).toContain('ui-border--default')
    expect(arrayItemShellClasses).not.toContain('pr-3')
    expect(arrayItemShellClasses).not.toContain('py-2')
    expect(arrayItemMainClasses).not.toContain('pt-[calc(var(--spacing)*2)]')
    expect(arrayItemActionsRailClasses()).toContain('self-start')
    expect(arrayItemActionsRailClasses()).toContain('mt-2')
    expect(arrayItemActionsRailClasses()).not.toContain('mr-1')
    expect(arrayItemActionsRailClasses({ compact: true })).toContain('mt-1')
    expect(arrayItemDragHandleClasses({ compact: true })).not.toContain('-mt-1')
  })

  it('keeps remove on the shared chrome hit target', () => {
    expect(arrayItemRemoveButtonClasses).toContain('ui-compact-control--icon-compact')
  })

  it('does not place trailing actions in the leading toolbar row', () => {
    expect(
      arrayItemToolbarRowClasses({ reserveDragHandleSlot: false, collapsible: false }),
    ).not.toContain('ml-auto')
    expect(
      arrayItemToolbarRowClasses({ reserveDragHandleSlot: false, collapsible: false }),
    ).not.toContain('pr-2')
  })

  it('does not use negative margin hacks on the drag handle', () => {
    expect(arrayItemDragHandleClasses()).not.toContain('-ml-')
  })

  it('aligns grip-only and caret-only toolbar content with the same leading chrome inset', () => {
    const gripOnly = arrayItemToolbarContentClasses({
      reserveDragHandleSlot: true,
      collapsible: false,
    })
    const caretOnly = arrayItemToolbarContentClasses({
      reserveDragHandleSlot: false,
      collapsible: true,
    })

    expect(gripOnly).toBe(caretOnly)
    expect(gripOnly).toContain('ui-collapsible-list-item__title')
  })

  it('uses flex for the leading toolbar row so chrome aligns with title copy', () => {
    expect(
      arrayItemToolbarRowClasses({ reserveDragHandleSlot: true, collapsible: false }),
    ).toContain('flex')
    expect(
      arrayItemToolbarRowClasses({ reserveDragHandleSlot: true, collapsible: false }),
    ).toContain('items-center')
  })

  it('bleeds detailed bodies to the shell edge with inline-start content inset', () => {
    expect(
      collapsibleListItemBodyClasses({ reserveDragHandleSlot: true, collapsible: false }),
    ).toContain('ui-collapsible-list-item__body')
    expect(
      collapsibleListItemBodyClasses({ reserveDragHandleSlot: true, collapsible: true }),
    ).toContain('ui-collapsible-list-item__body')
    expect(collapsibleListItemBodyClasses({ reserveDragHandleSlot: true, collapsible: true })).toBe(
      'ui-collapsible-list-item__body',
    )
    expect(
      collapsibleListItemBodyClasses({ reserveDragHandleSlot: true, collapsible: true }),
    ).not.toContain('ui-collapsible-list-item__summary')
  })

  it('paints the collapsible body on the canvas content plane', () => {
    const classes = collapsibleListItemBodyClasses({
      reserveDragHandleSlot: true,
      collapsible: true,
    })
    expect(classes).toBe('ui-collapsible-list-item__body')
  })

  it('applies shared surface classes for array item chrome', () => {
    expect(arrayItemShellVariants()).not.toContain('bg-surface-muted')
    expect(resolveFieldContainerChromeClasses({ surface: { emphasis: 'subtle' } })).toContain(
      'bg-surface-subtle',
    )
    const raised = resolveFieldContainerChromeClasses({ surface: { elevation: 'raised' } })
    expect(raised).toContain('bg-card')
    expect(raised).toContain('shadow-surface-raised')
  })

  it('uses a single-column shell for compact inline rows', () => {
    expect(arrayItemShellVariants({ layout: 'compactRow' })).toContain(
      'ui-collapsible-list-item--flat',
    )
    expect(arrayItemShellVariants({ layout: 'compactRow' })).not.toContain('py-2')
    expect(arrayItemShellVariants({ layout: 'compactRow' })).not.toContain('grid-cols-')
  })

  it('builds stacked compact row grid templates with a reserved actions column', () => {
    expect(buildArrayItemCompactRowGridTemplate(true)).toBe('auto minmax(0, 1fr) max-content')
    expect(buildArrayItemCompactRowGridTemplate(false)).toBe('minmax(0, 1fr) max-content')
    expect(arrayItemCompactRowClasses()).toContain('grid')
    expect(arrayItemCompactRowClasses()).toContain('items-start')
    expect(arrayItemCompactGripClasses()).toContain('self-start')
    expect(arrayItemCompactActionsClasses()).toContain('self-start')
    expect(arrayItemCompactActionsClasses()).toContain('items-center')
    expect(arrayItemActionsRailClasses({ embedded: true })).toContain('justify-self-end')
    expect(arrayItemActionsRailClasses({ embedded: true })).not.toContain('mt-1')
    expect(arrayItemActionsRailClasses({ embedded: true })).toContain('items-center')
    expect(arrayItemActionsRailClasses({ embedded: true })).toContain('self-center')
  })
})
