import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { EntityAnatomy } from '../entity-anatomy'
import { GREY_COAST_ENTITY } from '../../__tests__/entity.fixture'

type EntitySlot = 'leading' | 'media' | 'content' | 'description' | 'status' | 'trailing'

function querySlot(container: HTMLElement, slot: EntitySlot | 'trailing-secondary') {
  return container.querySelector<HTMLElement>(`[data-entity-item-slot="${slot}"]`)
}

function renderAnatomy(props: Partial<ComponentProps<typeof EntityAnatomy>> = {}) {
  const { container } = render(
    <MemoryRouter>
      <EntityAnatomy entity={GREY_COAST_ENTITY} density="compact" {...props} />
    </MemoryRouter>,
  )

  const anatomy = container.firstElementChild as HTMLElement

  return {
    anatomy,
    slot: (slot: EntitySlot | 'trailing-secondary') => querySlot(anatomy, slot),
  }
}

function cellOf(element: HTMLElement | null) {
  return {
    slot: element?.getAttribute('data-row-anatomy-slot'),
    column: element?.getAttribute('data-row-anatomy-column'),
  }
}

const SELECT_ACTION = {
  kind: 'action' as const,
  label: 'Select',
  onClick: () => undefined,
}

describe('EntityAnatomy row tracks', () => {
  it('is a row-anatomy grid with host-owned columns', () => {
    const { anatomy } = renderAnatomy()

    expect(anatomy).toHaveAttribute('data-row-anatomy')
    expect(anatomy.className).toContain('ui-row-anatomy')
    expect(anatomy.className).toContain('dash-entity-anatomy')
    expect(anatomy.className).not.toMatch(/(^|\s)gap-x-|(^|\s)items-(start|center)\b/)
  })

  it('places heading, description, and status in band, meta, and status cells', () => {
    const { slot } = renderAnatomy({
      entity: {
        heading: 'Amulet',
        classification: 'Adventuring Gear',
        description: 'Holy symbol',
        status: [{ kind: 'badge', label: 'Spellcasting focus' }],
      },
    })

    expect(cellOf(slot('content'))).toEqual({ slot: 'band', column: 'content' })
    expect(cellOf(slot('description'))).toEqual({ slot: 'meta', column: 'content' })
    expect(cellOf(slot('status'))).toEqual({ slot: 'status', column: 'content' })
    expect(slot('content')).toHaveTextContent('Amulet')
    expect(slot('content')).not.toHaveTextContent('Holy symbol')
  })

  it('stacks the selection-state line above status in the status cell', () => {
    const { slot } = renderAnatomy({
      entity: {
        heading: 'Dagger',
        selectionState: { label: 'Owned', provenance: ['Package'] },
        status: [{ kind: 'badge', label: 'Not proficient', tone: 'warning' }],
        statusComposition: 'metadata',
      },
    })

    const status = slot('status')
    const owned = screen.getByText('Owned')
    const warning = screen.getByText('Not proficient')

    expect(status).toContainElement(owned)
    expect(status).toContainElement(warning)
    expect(owned.compareDocumentPosition(warning) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(owned).toHaveClass('font-body-emphasis')
  })

  it('omits empty meta and status cells', () => {
    const { slot } = renderAnatomy({ entity: { heading: 'Grey Coast' } })

    expect(slot('description')).toBeNull()
    expect(slot('status')).toBeNull()
    expect(slot('leading')).toBeNull()
    expect(slot('trailing')).toBeNull()
  })

  it('places leading utilities in the band column and spans media beside the content stack', () => {
    const { slot } = renderAnatomy({
      leadingUtilities: [<span key="grip">Grip</span>, <span key="caret">Caret</span>],
      entity: {
        heading: 'Shortsword',
        media: <span data-testid="media">M</span>,
        status: [{ kind: 'text', label: 'Simple · Melee', variant: 'muted' }],
        statusComposition: 'metadata',
      },
    })

    expect(cellOf(slot('leading'))).toEqual({ slot: 'band', column: 'leading' })
    expect(cellOf(slot('media'))).toEqual({ slot: 'stretch', column: 'media' })
    expect(cellOf(slot('content'))).toEqual({ slot: 'band', column: 'content' })
    expect(cellOf(slot('status'))).toEqual({ slot: 'status', column: 'content' })
    expect(slot('leading')!.querySelectorAll('.dash-entity-leading__column')).toHaveLength(2)
    expect(slot('media')!.querySelector('[data-detail-row-leading-media]')).not.toBeNull()
  })

  it('reads the leading gap from the anatomy density publisher', () => {
    for (const density of ['compact', 'comfortable', 'spacious'] as const) {
      const { anatomy, slot } = renderAnatomy({
        density,
        leadingUtilities: [<span key="grip">Grip</span>],
        trailing: SELECT_ACTION,
      })

      const rail = slot('leading')?.querySelector('.dash-entity-leading')
      expect(rail).toHaveClass('dash-entity-leading')
      expect(rail?.className).not.toMatch(/dash-entity-leading--/)
      expect(anatomy.className).toContain(`dash-entity-anatomy--${density}`)
      cleanup()
    }
  })

  it('keeps the rail fallback when no ancestor publishes the leading gap', () => {
    const { anatomy, slot } = renderAnatomy({
      density: undefined,
      leadingUtilities: [<span key="grip">Grip</span>],
    })

    const rail = slot('leading')?.querySelector('.dash-entity-leading')
    expect(rail).toHaveClass('dash-entity-leading')
    expect(rail?.className).not.toMatch(/dash-entity-leading--/)
    expect(anatomy.className).not.toMatch(/dash-entity-anatomy--/)

    const css = readFileSync(
      path.join(path.dirname(fileURLToPath(import.meta.url)), '../dash-entity-leading.css'),
      'utf8',
    )
    expect(css).toContain(
      'padding-inline-end: var(--entity-leading-content-gap, calc(var(--spacing) * 3))',
    )
    expect(css).not.toContain('dash-entity-leading--')
  })
})

describe('EntityAnatomy trailing kind to cell', () => {
  it('maps action to the band cell', () => {
    const { slot } = renderAnatomy({ trailing: SELECT_ACTION })

    expect(cellOf(slot('trailing'))).toEqual({ slot: 'band', column: 'trailing' })
    expect(screen.getByRole('button', { name: 'Select' })).toBeInTheDocument()
  })

  it('maps utility to the full cell', () => {
    const { slot } = renderAnatomy({
      trailing: { kind: 'utility', content: <button type="button">Remove</button> },
    })

    expect(cellOf(slot('trailing'))).toEqual({ slot: 'full', column: 'trailing' })
  })

  it('maps chevron indicator to full and quantity indicator to band', () => {
    const chevron = renderAnatomy({ trailing: { kind: 'indicator', variant: 'chevron' } })
    expect(cellOf(chevron.slot('trailing')).slot).toBe('full')

    const quantity = renderAnatomy({
      trailing: { kind: 'indicator', variant: 'quantity', quantity: 3 },
    })
    expect(cellOf(quantity.slot('trailing')).slot).toBe('band')
    expect(screen.getByText('×3')).toHaveClass('text-sm')
  })

  it('renders provenance labels and meta at 12px while quantity stays 14px', () => {
    renderAnatomy({
      trailing: { kind: 'indicator', variant: 'label', label: 'Purchased · 10 GP' },
    })
    expect(screen.getByText('Purchased · 10 GP')).toHaveClass('text-style-caption')
    expect(screen.getByText('Purchased · 10 GP')).not.toHaveClass('text-sm')

    renderAnatomy({
      trailing: {
        kind: 'indicator',
        variant: 'quantity',
        quantity: 2,
        format: 'additional',
        meta: 'Purchased · 4 GP',
      },
    })
    expect(screen.getByText('+2')).toHaveClass('text-sm')
    expect(screen.getByText('Purchased · 4 GP')).toHaveClass('text-style-caption')
  })

  it('renders an additional quantity including one', () => {
    renderAnatomy({
      trailing: { kind: 'indicator', variant: 'quantity', quantity: 1, format: 'additional' },
    })
    expect(screen.getByText('+1')).toBeInTheDocument()
  })

  it('renders the group secondary inline in the band cell, before the control', () => {
    const { slot } = renderAnatomy({
      trailing: {
        kind: 'group',
        primary: <button type="button">Add</button>,
        secondary: { kind: 'price', label: '30 GP' },
      },
    })

    const trailing = slot('trailing')
    expect(cellOf(trailing)).toEqual({ slot: 'band', column: 'trailing' })
    expect(trailing).toHaveTextContent('30 GP')
    expect(slot('trailing-secondary')?.textContent).toBe('30 GP')
    expect(slot('trailing-secondary')).toHaveClass(
      'text-style-caption',
      'font-body-emphasis',
      'tabular-nums',
      'text-foreground',
    )
    expect(slot('trailing-secondary')).not.toHaveClass('text-style-label')
    expect(slot('trailing-secondary')).not.toHaveClass('text-muted-foreground')
    expect(trailing?.textContent).toBe('30 GPAdd')
  })

  it('centers trailing meta with its control without offsetting the cell', () => {
    const { slot } = renderAnatomy({ trailing: SELECT_ACTION })

    const content = slot('trailing')?.firstElementChild as HTMLElement
    expect(content.className).toMatch(/\bitems-center\b/)
    expect(content.className).not.toMatch(/\bself-|\bmt-/)
  })

  it('renders compact labeled trailing actions at xs', () => {
    renderAnatomy({ trailing: SELECT_ACTION, density: 'compact' })
    expect(screen.getByRole('button', { name: 'Select' })).toHaveClass('ui-button--xs')
  })

  it('renders spacious labeled trailing actions at sm', () => {
    renderAnatomy({
      density: 'spacious',
      trailing: { kind: 'action', label: 'Review', onClick: () => undefined },
    })
    expect(screen.getByRole('button', { name: 'Review' })).toHaveClass('ui-button--sm')
  })

  it('renders picker intent actions at xs via CatalogPickerRowAction', () => {
    renderAnatomy({
      density: 'spacious',
      trailing: {
        kind: 'action',
        label: 'Add',
        intent: 'add',
        onClick: () => undefined,
      },
    })
    const add = screen.getByRole('button', { name: 'Add' })
    expect(add).toHaveClass('ui-button--xs')
    expect(add).not.toHaveClass('ui-button--sm')
  })
})
