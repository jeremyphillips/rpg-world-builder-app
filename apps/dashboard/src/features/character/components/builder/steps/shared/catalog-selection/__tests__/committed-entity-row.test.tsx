import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { CommittedEntityRow } from '../committed-entity-row'
import type { BuilderCatalogSelectionOptionModel } from '../builder-catalog-selection.types'
import { formatDetailsForName } from '../catalog-selection-copy.lib'

function rectsOverlap(a: DOMRect, b: DOMRect, gapPx = 1): boolean {
  return !(
    a.right <= b.left + gapPx ||
    a.left >= b.right - gapPx ||
    a.bottom <= b.top + gapPx ||
    a.top >= b.bottom - gapPx
  )
}

function buildOption(heading: string): BuilderCatalogSelectionOptionModel {
  return {
    id: 'option-1',
    entity: {
      heading,
      supportingMetadata: ['Sample facts'],
    },
    leadMedia: <div aria-hidden className="size-16 shrink-0 rounded-md bg-muted" />,
    sheet: { title: heading, selectLabel: 'Select' },
  }
}

function renderCommittedRowAtWidth(
  props: Partial<ComponentProps<typeof CommittedEntityRow>> & {
    heading: string
    changeLabel: string
  },
  widthPx: number,
) {
  const option = buildOption(props.heading)
  const result = render(
    <div style={{ width: widthPx }}>
      <CommittedEntityRow
        option={option}
        changeLabel={props.changeLabel}
        removeLabel="Remove"
        removeOverflowLabel="Remove lineage"
        showChange={props.showChange ?? true}
        showRemoveDirect={props.showRemoveDirect ?? false}
        showRemoveOverflow={props.showRemoveOverflow ?? false}
        onDetails={props.onDetails ?? vi.fn()}
        onChange={props.onChange ?? vi.fn()}
        onRemove={props.onRemove ?? vi.fn()}
      />
    </div>,
  )
  return { ...result, option }
}

describe('CommittedEntityRow', () => {
  it('keeps Details and Change actions separated at a 320px column width', () => {
    renderCommittedRowAtWidth({ heading: 'Gnome', changeLabel: 'Change species' }, 320)

    const details = screen.getByRole('button', {
      name: formatDetailsForName('Gnome'),
    })
    const change = screen.getByRole('button', { name: 'Change species for Gnome' })

    expect(details).toBeVisible()
    expect(change).toBeVisible()
    expect(rectsOverlap(details.getBoundingClientRect(), change.getBoundingClientRect())).toBe(
      false,
    )
  })

  it('keeps Details and Change lineage separated for a committed child at 320px', () => {
    renderCommittedRowAtWidth({ heading: 'Forest Gnome', changeLabel: 'Change lineage' }, 320)

    const details = screen.getByRole('button', {
      name: formatDetailsForName('Forest Gnome'),
    })
    const change = screen.getByRole('button', { name: 'Change lineage for Forest Gnome' })

    expect(rectsOverlap(details.getBoundingClientRect(), change.getBoundingClientRect())).toBe(
      false,
    )
  })

  it('stacks Change below Details in document order for keyboard access', () => {
    renderCommittedRowAtWidth({ heading: 'Elf', changeLabel: 'Change species' }, 320)

    const details = screen.getByRole('button', { name: formatDetailsForName('Elf') })
    const change = screen.getByRole('button', { name: 'Change species for Elf' })

    expect(details.compareDocumentPosition(change) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
