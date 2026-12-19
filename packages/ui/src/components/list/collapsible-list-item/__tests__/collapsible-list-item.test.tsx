import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '../../../button/button.client'
import { Text } from '../../../typography/text'
import { CollapsibleListItem } from '../collapsible-list-item.client'
import {
  collapsibleListItemFlatShellPaddingClasses,
  collapsibleListItemHeaderStackSummaryGapClasses,
  collapsibleListItemHeaderVerticalPaddingVariants,
} from '../collapsible-list-item.variants'

describe('CollapsibleListItem', () => {
  it('renders header content and positions actions in the header row', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="alpha"
        titleId="alpha-title"
        toolbarAriaLabel="Alpha item"
        collapsible={false}
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Alpha header</span>}
        actions={
          <Button variant="primary" type="button">
            Add
          </Button>
        }
      />,
    )

    expect(screen.getByText('Alpha header')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument()
    expect(container.firstChild).toHaveClass(
      'ui-collapsible-list-item',
      collapsibleListItemFlatShellPaddingClasses,
    )
    expect(container.firstChild).not.toHaveClass('flex-col')
  })

  it('reserves the caret column on a row that does not render a button', () => {
    render(
      <CollapsibleListItem
        itemId="aligned"
        titleId="aligned-title"
        toolbarAriaLabel="Aligned item"
        collapsible={false}
        reserveCaretSlot
        header={<span>You can see it</span>}
      />,
    )

    const title = screen.getByText('You can see it')
    const column = title.parentElement?.previousElementSibling
    expect(screen.queryByRole('button', { name: /Aligned item/ })).not.toBeInTheDocument()
    expect(column).toHaveAttribute('aria-hidden', 'true')
    expect(column).toHaveClass('ui-collapsible-list-item__chrome')
  })

  it('keeps disclosure padding when a body is mounted without a caret', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="alpha-body"
        titleId="alpha-body-title"
        toolbarAriaLabel="Alpha body item"
        collapsible={false}
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Alpha header</span>}
        body={<p>Expanded details</p>}
        actions={
          <Button variant="primary" type="button">
            Remove
          </Button>
        }
      />,
    )

    const shell = container.firstChild as HTMLElement
    const headerRow = shell.firstElementChild as HTMLElement
    const body = screen.getByText('Expanded details').parentElement

    expect(shell).toHaveClass('ui-collapsible-list-item', 'ui-border--default')
    expect(shell).not.toHaveClass('ui-collapsible-list-item--flat')
    expect(shell).not.toHaveClass('py-2')
    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).not.toHaveClass('bg-background', '-ml-2')
  })

  it('wires collapse button aria attributes and toggles expanded body', async () => {
    const user = userEvent.setup()
    const onToggleCollapse = vi.fn()

    render(
      <CollapsibleListItem
        itemId="beta"
        titleId="beta-title"
        toolbarAriaLabel="Beta item"
        collapsible
        collapsed
        onToggleCollapse={onToggleCollapse}
        header={<span>Beta header</span>}
        body={<p>Expanded details</p>}
      />,
    )

    const collapseButton = screen.getByRole('button', { name: 'Expand Beta item' })
    expect(collapseButton).toHaveAttribute('aria-expanded', 'false')
    expect(collapseButton).toHaveAttribute('aria-controls', 'beta-body')
    expect(collapseButton.querySelector('svg')).toHaveClass('-rotate-90')
    expect(screen.getByText('Expanded details').parentElement).toHaveAttribute('hidden')

    await user.click(collapseButton)
    expect(onToggleCollapse).toHaveBeenCalledTimes(1)
  })

  it('shows body content when expanded', () => {
    render(
      <CollapsibleListItem
        itemId="gamma"
        titleId="gamma-title"
        toolbarAriaLabel="Gamma item"
        collapsible
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Gamma header</span>}
        body={<p>Visible details</p>}
      />,
    )

    const body = screen.getByText('Visible details').parentElement
    expect(body).not.toHaveAttribute('hidden')
    expect(body).not.toHaveAttribute('aria-hidden', 'true')
  })

  it('centers actions on the title row for default disclosure layout', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="epsilon"
        titleId="epsilon-title"
        toolbarAriaLabel="Epsilon item"
        collapsible
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Epsilon header</span>}
        summary={<span>Warning badge</span>}
        body={<p>Expanded details</p>}
        actions={
          <Button variant="primary" type="button">
            Add
          </Button>
        }
      />,
    )

    const shell = container.firstChild as HTMLElement
    const headerRow = shell.firstElementChild as HTMLElement
    const headerStack = headerRow.firstElementChild as HTMLElement
    const addButton = screen.getByRole('button', { name: 'Add' })
    const body = screen.getByText('Expanded details').parentElement
    const summary = screen.getByText('Warning badge').parentElement

    expect(shell).toHaveClass('ui-collapsible-list-item', 'ui-border--default')
    expect(shell).not.toHaveClass('ui-collapsible-list-item--flat')
    expect(shell).not.toHaveClass('grid-cols-[minmax(0,1fr)_auto]')
    expect(headerRow).toHaveClass('flex', 'items-center')
    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
    expect(headerStack).toHaveClass(collapsibleListItemHeaderStackSummaryGapClasses)
    expect(headerRow.contains(addButton)).toBe(true)
    expect(summary).toHaveClass('ui-collapsible-list-item__summary')
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).not.toHaveClass('-ml-2', 'bg-background')
    expect(screen.getByRole('group', { name: 'Item actions' })).toBeInTheDocument()
  })

  it('defaults to centered actions when no drag handle is shown', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="zeta"
        titleId="zeta-title"
        toolbarAriaLabel="Zeta item"
        collapsible
        collapsed
        onToggleCollapse={vi.fn()}
        header={<span>Zeta header</span>}
        actions={
          <Button variant="primary" type="button">
            Add
          </Button>
        }
      />,
    )

    expect(container.firstChild).toHaveClass('ui-collapsible-list-item', 'ui-border--default')
    expect(container.firstChild).not.toHaveClass('ui-collapsible-list-item--flat')
  })

  it('keeps header row rhythm invariant when summary is visible but body is collapsed', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="theta"
        titleId="theta-title"
        toolbarAriaLabel="Theta item"
        collapsible
        collapsed
        onToggleCollapse={vi.fn()}
        header={<span>Theta header</span>}
        summary={<span>Theta summary</span>}
        body={<p>Expanded details</p>}
      />,
    )

    const headerRow = (container.firstChild as HTMLElement).firstElementChild as HTMLElement
    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
  })

  it('keeps header row rhythm when summary is absent', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="eta"
        titleId="eta-title"
        toolbarAriaLabel="Eta item"
        collapsible
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Eta header</span>}
        body={<p>Expanded details</p>}
      />,
    )

    const headerRow = (container.firstChild as HTMLElement).firstElementChild as HTMLElement
    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
    expect(headerRow.firstElementChild).not.toHaveClass(
      collapsibleListItemHeaderStackSummaryGapClasses,
    )
  })

  it('uses the same compact header rhythm when expanded as when collapsed', () => {
    const sharedProps = {
      itemId: 'iota',
      titleId: 'iota-title',
      toolbarAriaLabel: 'Iota item',
      collapsible: true,
      onToggleCollapse: vi.fn(),
      header: <span>Iota header</span>,
      summary: <span>Iota summary</span>,
      body: <p>Expanded details</p>,
    }

    const { container: collapsedContainer } = render(
      <CollapsibleListItem {...sharedProps} collapsed />,
    )
    const { container: expandedContainer } = render(
      <CollapsibleListItem {...sharedProps} collapsed={false} />,
    )

    const collapsedHeaderRow = (collapsedContainer.firstChild as HTMLElement)
      .firstElementChild as HTMLElement
    const expandedHeaderRow = (expandedContainer.firstChild as HTMLElement)
      .firstElementChild as HTMLElement

    expect(collapsedHeaderRow.className).toBe(expandedHeaderRow.className)
  })

  it('does not apply header vertical padding in entity-card row layout', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="entity-card-row"
        titleId="entity-card-row-title"
        toolbarAriaLabel="Entity card row"
        rowLayout="entity-card"
        collapsible
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Entity card header</span>}
        body={<p>Entity card details</p>}
      />,
    )

    const shell = container.firstChild as HTMLElement
    const headerRow = shell.firstElementChild as HTMLElement
    expect(headerRow).not.toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
    expect(shell.className).not.toMatch(/\bpy-\d/)
    expect(shell.className).not.toMatch(/\bpl-\d/)
    expect(headerRow.className).not.toMatch(/\bpy-\d/)
  })

  it('applies catalog picker row surface tone on the shell', () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="catalog-row"
        titleId="catalog-row-title"
        toolbarAriaLabel="Catalog row"
        preset="catalog"
        collapsible={false}
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<span>Catalog header</span>}
      />,
    )

    const shell = container.firstChild
    expect(shell).toHaveClass(
      'ui-card',
      'ui-card--quiet',
      'ui-card--static',
      'ui-collapsible-list-item--catalog',
      'pb-0',
    )
    expect(shell).not.toHaveClass('rounded-md')
  })

  it('applies catalog body wash classes when preset is catalog', () => {
    render(
      <CollapsibleListItem
        itemId="catalog-body"
        toolbarAriaLabel="Catalog body"
        preset="catalog"
        collapsible
        header={<span>Catalog header</span>}
        body={<p>Catalog details</p>}
      />,
    )

    const body = screen.getByText('Catalog details').parentElement
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).not.toHaveClass('border-t', 'bg-surface-muted')
    expect(body?.closest('.ui-collapsible-list-item')).toHaveClass(
      'ui-collapsible-list-item--catalog',
    )
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <CollapsibleListItem
        itemId="delta"
        titleId="delta-title"
        toolbarAriaLabel="Delta item"
        collapsible
        collapsed={false}
        onToggleCollapse={vi.fn()}
        header={<Text>Delta header</Text>}
        summary={<Text variant="muted">Summary line</Text>}
        body={<p>Detail body</p>}
        actions={
          <Button variant="primary" type="button">
            Remove
          </Button>
        }
      />,
    )

    await expectNoAxeViolations(container)
  })
})
