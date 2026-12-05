import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../../../classes/lib/class-feature-form-labels'
import { isElementOutsideScrollport } from '../internal/is-element-outside-scrollport'
import {
  masterDetailEmptyListLabel,
  masterDetailEmptySectionLabel,
} from '../../../../lib/master-detail/master-detail-constants'
import type { MasterDetailListItem } from '../../../../lib/master-detail/master-detail-list-item.types'
import { MasterDetailListPanel } from '../master-detail-list-panel'

vi.mock('../internal/is-element-outside-scrollport', () => ({
  isElementOutsideScrollport: vi.fn(() => false),
}))

const items: MasterDetailListItem[] = [
  {
    id: 'a',
    title: 'Rage',
    meta: {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { kind: 'custom', level: 1 },
    },
  },
  {
    id: 'b',
    title: 'Unarmored Defense',
    meta: {
      provenance: 'homebrew',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { kind: 'subclass-choice', level: 1 },
    },
  },
]

function baseProps() {
  return {
    items,
    selectedItemId: 'a',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: vi.fn(),
    onSelectItem: vi.fn(),
  }
}

beforeAll(() => {
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = vi.fn()
  }
})

describe('MasterDetailListPanel', () => {
  beforeEach(() => {
    vi.mocked(isElementOutsideScrollport).mockReturnValue(false)
    vi.mocked(HTMLElement.prototype.scrollIntoView as typeof vi.fn).mockClear()
  })

  it('renders the list title at nav heading scale (16px) independent of panel density', () => {
    render(<MasterDetailListPanel {...baseProps()} />)

    expect(screen.getByText('Features')).toHaveClass('heading-style-nav')
    expect(screen.getByText('Features')).not.toHaveClass('heading-style-card')
  })

  it('renders the acquisition menu in place of the default add button', () => {
    render(
      <MasterDetailListPanel
        {...baseProps()}
        acquisition={{
          label: 'Custom add',
          groups: [],
          options: [],
          onSelectItem: vi.fn(),
        }}
      />,
    )

    expect(screen.getByRole('button', { name: 'Custom add' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add feature/i })).not.toBeInTheDocument()
  })

  it('derives acquisition search placeholder from itemNoun instead of the trigger label', async () => {
    const user = userEvent.setup()
    render(
      <MasterDetailListPanel
        {...baseProps()}
        acquisition={{
          label: 'Add',
          groups: [],
          options: [
            {
              id: 'custom',
              label: 'Custom feature',
              availability: { status: 'available' },
            },
          ],
          onSelectItem: vi.fn(),
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('searchbox', { name: 'Search features…' })).toBeInTheDocument()
  })

  it('calls onAdd when the add button is clicked', async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<MasterDetailListPanel {...props} />)

    await user.click(screen.getByRole('button', { name: /Add feature/i }))
    expect(props.onAdd).toHaveBeenCalledOnce()
  })

  it('uses compact interactive list selected chrome on the current row', () => {
    render(<MasterDetailListPanel {...baseProps()} selectedItemId="a" />)

    const selected = screen.getByRole('button', { name: /Rage/i })
    const unselected = screen.getByRole('button', { name: /Unarmored Defense/i })

    expect(selected).toHaveClass(
      'ui-interactive-list__main',
      'ui-interactive-list__main--interactive',
    )
    expect(selected).not.toHaveClass('ui-card', 'ui-card--selected')
    expect(selected.closest('.ui-interactive-list__row')).toHaveClass(
      'ui-interactive-row--fill-surface',
    )
    expect(unselected.closest('.ui-interactive-list__row')).not.toHaveClass(
      'ui-interactive-row--fill-surface',
    )
    expect(screen.getByRole('navigation', { name: 'Features' })).not.toHaveClass(
      'border-border-subtle',
    )
  })

  it('renders a flush compact list body without scrollport padding', () => {
    render(<MasterDetailListPanel {...baseProps()} />)

    const list = screen.getByRole('list')
    expect(list).toHaveClass('ui-interactive-list', 'ui-list--compact')
    expect(list.className).not.toMatch(/\bp-2\b/)
    expect(list.className).not.toMatch(/\bgap-2\b/)
  })

  it('calls onSelectItem with the row id when the whole row is clicked', async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<MasterDetailListPanel {...props} />)

    await user.click(screen.getByRole('button', { name: /Unarmored Defense/i }))
    expect(props.onSelectItem).toHaveBeenCalledWith('b')
  })

  it('renders eyebrow above the title and kind labels in captions', () => {
    render(<MasterDetailListPanel {...baseProps()} />)

    expect(screen.getAllByText('Level 1')).toHaveLength(2)
    expect(screen.getByText('Custom')).toBeInTheDocument()
    expect(screen.getByText('Subclass')).toBeInTheDocument()
  })

  it('renders campaign-unavailable metadata below the title', () => {
    render(
      <MasterDetailListPanel
        {...baseProps()}
        items={[
          {
            id: 'a',
            title: 'Legacy Option',
            meta: {
              provenance: 'system',
              persistence: 'persisted',
              captionContentKey: 'class-features',
              captionFacts: { level: 5 },
            },
            availabilityStatusLabel: 'Unavailable',
          },
        ]}
      />,
    )

    expect(screen.getByText('Legacy Option')).toBeInTheDocument()
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
  })

  it('renders the empty label when there are no items', () => {
    render(<MasterDetailListPanel {...baseProps()} items={[]} selectedItemId={null} />)
    const emptyLabel = screen.getByText(
      masterDetailEmptyListLabel(CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN),
    )
    expect(emptyLabel).toBeInTheDocument()
    expect(emptyLabel).toHaveClass(
      'ui-interactive-list__empty',
      'ui-interactive-list__empty--start',
    )
    expect(document.querySelector('[data-master-detail-list-scroll]')).toBeNull()
  })

  it('marks rows with validation errors and shows a metadata badge', () => {
    const errorItems: MasterDetailListItem[] = [
      {
        id: 'a',
        title: 'Rage',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 1 },
        },
        issueCount: 2,
        hasError: true,
      },
    ]
    render(<MasterDetailListPanel {...baseProps()} items={errorItems} />)

    expect(screen.getByRole('button', { name: /Rage.*2 validation issues/i })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByText('2', { selector: '[aria-hidden="true"]' })).toBeInTheDocument()
  })

  it('renders a decorative chevron in each row end region', () => {
    render(<MasterDetailListPanel {...baseProps()} />)

    expect(document.querySelectorAll('[data-icon="chevron-right"]')).toHaveLength(2)
  })

  it('does not render row delete or drag controls by default', () => {
    render(<MasterDetailListPanel {...baseProps()} />)

    expect(screen.queryByRole('button', { name: /Remove/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Drag to reorder/i })).not.toBeInTheDocument()
  })

  it('renders drag handles when list reorder is enabled', () => {
    render(<MasterDetailListPanel {...baseProps()} onListMove={vi.fn()} />)

    expect(screen.getAllByRole('button', { name: /Drag to reorder/i })).toHaveLength(2)
  })

  it('keeps header and count supplement outside the scroll region', () => {
    render(
      <MasterDetailListPanel
        {...baseProps()}
        countSupplement={{
          scope: { availableCount: 2, unavailableCount: 0, visibleCount: 2 },
          showUnavailable: false,
          onShow: () => {},
          onHide: () => {},
        }}
      />,
    )

    const scrollRegion = document.querySelector('[data-master-detail-list-scroll]')
    const listShell = scrollRegion?.closest('nav')
    expect(scrollRegion).toBeInTheDocument()
    expect(scrollRegion).toHaveClass('overflow-y-auto', 'scrollbar-slim', 'pe-0')
    expect(scrollRegion?.parentElement).toHaveClass('relative')
    expect(scrollRegion).not.toHaveClass('master-detail-list-shell-viewport-cap')
    expect(listShell).toHaveClass('master-detail-list-shell-viewport-cap')
    expect(scrollRegion).not.toContainElement(screen.getByRole('button', { name: /Add feature/i }))
    expect(scrollRegion).not.toContainElement(screen.getByText('2 available'))
    expect(
      screen.getByText('2 available').closest('.master-detail-list__supplement'),
    ).toBeInTheDocument()
  })

  it('renders invalid item count aligned right in the count supplement row', () => {
    render(
      <MasterDetailListPanel
        {...baseProps()}
        countSupplement={{
          scope: { availableCount: 22, unavailableCount: 1, visibleCount: 22 },
          showUnavailable: false,
          onShow: () => {},
          onHide: () => {},
        }}
        invalidItemCount={3}
      />,
    )

    const supplementRow = screen
      .getByText(/22 available/i)
      .closest('.master-detail-list__supplement')
    expect(supplementRow).toHaveClass('justify-between')
    expect(screen.getByText('3', { selector: '[aria-hidden="true"]' })).toBeInTheDocument()
  })

  it('does not scroll into view on initial mount', () => {
    render(<MasterDetailListPanel {...baseProps()} selectedItemId="a" />)

    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('scrolls the selected row into view when selection identity changes off-scrollport', () => {
    const { rerender } = render(<MasterDetailListPanel {...baseProps()} selectedItemId="a" />)

    vi.mocked(isElementOutsideScrollport).mockReturnValue(true)
    rerender(<MasterDetailListPanel {...baseProps()} selectedItemId="b" />)

    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('scrolls into view when the visible list projection changes off-scrollport', () => {
    const { rerender } = render(<MasterDetailListPanel {...baseProps()} selectedItemId="a" />)

    vi.mocked(isElementOutsideScrollport).mockReturnValue(true)
    rerender(
      <MasterDetailListPanel
        {...baseProps()}
        selectedItemId="a"
        items={[
          { id: 'a', title: 'Rage' },
          { id: 'x', title: 'Revealed Row' },
        ]}
      />,
    )

    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('does not scroll into view when the selected row is already in the scrollport', () => {
    const { rerender } = render(<MasterDetailListPanel {...baseProps()} selectedItemId="a" />)

    vi.mocked(isElementOutsideScrollport).mockReturnValue(false)
    rerender(<MasterDetailListPanel {...baseProps()} selectedItemId="b" />)

    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('renders grouped sections in one nav with one count and per-group add controls', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    const onAddActions = vi.fn()
    const onAddReactions = vi.fn()

    render(
      <MasterDetailListPanel
        ariaLabel="Actions"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedItemId="bite"
        onSelectItem={onSelectItem}
        countSupplement={{
          scope: { availableCount: 2, unavailableCount: 0, visibleCount: 2 },
          showUnavailable: false,
          onShow: () => {},
          onHide: () => {},
        }}
        invalidItemCount={1}
        addLabel="Add action"
        groups={[
          {
            id: 'actions',
            title: 'Actions',
            onAdd: onAddActions,
            items: [{ id: 'bite', title: 'Bite' }],
          },
          {
            id: 'reactions',
            title: 'Reactions',
            onAdd: onAddReactions,
            items: [{ id: 'parry', title: 'Parry' }],
          },
        ]}
      />,
    )

    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    expect(screen.getAllByText('2 available')).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Reactions' })).toBeInTheDocument()

    const actionsSection = screen.getByRole('region', { name: 'Actions' })
    const reactionsSection = screen.getByRole('region', { name: 'Reactions' })
    expect(actionsSection.nextElementSibling).toBe(reactionsSection)
    expect(document.querySelectorAll('.master-detail-list__section-header')).toHaveLength(2)
    expect(document.querySelector('[data-master-detail-list-scroll]')).toHaveClass(
      'master-detail-list__scroll',
    )

    const addButtons = screen.getAllByRole('button', { name: 'Add action' })
    await user.click(addButtons[1]!)
    expect(onAddReactions).toHaveBeenCalledOnce()
    expect(onAddActions).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /Parry/i }))
    expect(onSelectItem).toHaveBeenCalledWith('parry')
  })

  it('renders contextual empty copy under an empty grouped section', () => {
    render(
      <MasterDetailListPanel
        ariaLabel="Actions"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        groups={[
          {
            id: 'actions',
            title: 'Actions',
            items: [{ id: 'bite', title: 'Bite' }],
          },
          {
            id: 'bonus',
            title: 'Bonus actions',
            items: [],
          },
        ]}
      />,
    )

    const empty = screen.getByText(masterDetailEmptySectionLabel('bonus actions'))
    expect(empty).toHaveClass('ui-interactive-list__empty--start')
    expect(empty.closest('.ui-interactive-list')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bonus/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Bite/i })).toBeInTheDocument()
  })

  it('derives grouped empty copy from a string section title when emptyLabel is omitted', () => {
    render(
      <MasterDetailListPanel
        ariaLabel="Actions"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        groups={[
          {
            id: 'actions',
            title: 'Actions',
            items: [],
          },
        ]}
      />,
    )

    expect(screen.getByText(masterDetailEmptySectionLabel('actions'))).toHaveClass(
      'ui-interactive-list__empty--start',
    )
  })

  it('falls back to the panel item noun when the section title is not a plain string', () => {
    render(
      <MasterDetailListPanel
        ariaLabel="Features"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        groups={[
          {
            id: 'features',
            title: 'Features',
            items: [],
          },
        ]}
      />,
    )

    expect(
      screen.getByText(masterDetailEmptyListLabel(CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN)),
    ).toHaveClass('ui-interactive-list__empty--start')
  })

  it('renders empty placeholders for multiple consecutive empty groups', () => {
    render(
      <MasterDetailListPanel
        ariaLabel="Actions"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedItemId={null}
        onSelectItem={vi.fn()}
        groups={[
          { id: 'bonus', title: 'Bonus actions', items: [] },
          { id: 'reactions', title: 'Reactions', items: [] },
        ]}
      />,
    )

    expect(screen.getByText(masterDetailEmptySectionLabel('bonus actions'))).toBeInTheDocument()
    expect(screen.getByText(masterDetailEmptySectionLabel('reactions'))).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<MasterDetailListPanel {...baseProps()} />)
    await expectNoAxeViolations(container)
  })
})
