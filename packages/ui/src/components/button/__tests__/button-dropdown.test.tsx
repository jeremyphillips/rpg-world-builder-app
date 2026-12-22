import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { describe, expect, it, vi } from 'vitest'

import {
  BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL,
  buttonDropdownFamilyOptionCountCopy,
} from '../button-dropdown.lib'
import { ButtonDropdown } from '../button-dropdown.client'

const grantSearchNoun = { singular: 'grant', plural: 'grants' } as const
const traitSearchNoun = { singular: 'trait', plural: 'traits' } as const

const groups = [
  { id: 'proficiencies', label: 'Proficiencies & training' },
  { id: 'combat-traits', label: 'Combat & traits' },
]

const items = [
  {
    id: 'skill-proficiency',
    label: 'Skill proficiency',
    metadata: 'Grant proficiency with specific skills or a pool.',
    groupId: 'proficiencies',
  },
  {
    id: 'movement-bonus',
    label: 'Movement bonus',
    metadata: 'Increase a movement mode speed.',
    groupId: 'combat-traits',
    searchTerms: ['walking speed'],
  },
  {
    id: 'language',
    label: 'Language',
    metadata: 'Grant knowledge of a language.',
    groupId: 'proficiencies',
    disabled: true,
    note: 'Already added',
  },
]

describe('ButtonDropdown', () => {
  it('keeps an empty group label out of the accessibility tree and after labeled groups', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add to sequence"
        enableSearch={false}
        groups={[
          { id: 'attack', label: '' },
          { id: 'other', label: 'Other actions' },
        ]}
        items={[
          { id: 'attack-group', label: 'Attack group', groupId: 'attack' },
          { id: 'breath', label: 'Fire Breath', groupId: 'other' },
          { id: 'loose', label: 'Loose item' },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add to sequence' }))
    const menu = screen.getByRole('menu', { name: 'Add to sequence' })
    const text = menu.textContent ?? ''
    expect(text.indexOf('Attack group')).toBeLessThan(text.indexOf('Other actions'))
    expect(text.indexOf('Other actions')).toBeLessThan(text.indexOf('Loose item'))
    const groups = screen.getAllByRole('group')
    expect(groups[0]).not.toHaveAttribute('aria-labelledby')
    expect(groups[1]).toHaveAttribute('aria-labelledby')
    expect(screen.getByText('Other actions')).toBeInTheDocument()
  })

  it('prefers disabledReason over joined metadata for disabled rows', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={[]}
        items={[
          {
            id: 'blocked',
            label: 'Spellcasting',
            metadata: 'Casts referenced spells.',
            disabled: true,
            disabledReason: 'Only one Spellcasting profile is allowed.',
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    expect(screen.getByText('Only one Spellcasting profile is allowed.')).toBeInTheDocument()
    expect(screen.queryByText('Casts referenced spells.')).not.toBeInTheDocument()
  })

  it('keeps metadata and note joined for enabled warn rows', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={[]}
        items={[
          {
            id: 'warn',
            label: 'Movement bonus',
            metadata: 'Increase a movement mode speed.',
            note: 'Already added',
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    expect(screen.getByText(/Increase a movement mode speed/i)).toBeInTheDocument()
    expect(screen.getByText(/Already added/i)).toBeInTheDocument()
  })

  it('does not select a disabled row with Enter from the search field', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add grant"
        enableSearch={false}
        groups={[]}
        items={[
          { id: 'open', label: 'Open option' },
          {
            id: 'blocked',
            label: 'Blocked option',
            disabled: true,
            disabledReason: 'Only one is allowed.',
          },
        ]}
        onSelectItem={onSelectItem}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onSelectItem).not.toHaveBeenCalled()
    await user.keyboard('{ArrowUp}{Enter}')
    expect(onSelectItem).toHaveBeenCalledWith('open')
  })

  it('shows an alias caption under metadata when aliases are provided', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[]}
        items={[
          {
            id: 'damage-absorption',
            label: 'Damage Absorption',
            metadata: 'Regains Hit Points from a damage type.',
            aliases: ['Fire Absorption', 'Lightning Absorption'],
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(
      screen.getByText(/Also known as: Fire Absorption, Lightning Absorption/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Regains Hit Points from a damage type/i)).toBeInTheDocument()
  })

  it('renders grouped sections when closed and opens a searchable menu', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    expect(screen.getByText('Proficiencies & training')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search grants…' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Skill proficiency/i })).toBeInTheDocument()
    expect(screen.getByText(/Already added/i)).toBeInTheDocument()
  })

  it('selects an item and closes the panel', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={onSelectItem}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    await user.click(screen.getByRole('menuitem', { name: /Movement bonus/i }))
    expect(onSelectItem).toHaveBeenCalledWith('movement-bonus')
    expect(screen.queryByRole('searchbox', { name: 'Search grants…' })).not.toBeInTheDocument()
  })

  it('filters to a ranked flat list while searching', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search grants…' }), 'walking')

    expect(screen.getByRole('menuitem', { name: /Movement bonus/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Skill proficiency/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Proficiencies & training')).not.toBeInTheDocument()
  })

  it('supports keyboard selection from the search field', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={onSelectItem}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    const search = screen.getByRole('searchbox', { name: 'Search grants…' })
    await user.type(search, 'skill')
    await user.keyboard('{Enter}')
    expect(onSelectItem).toHaveBeenCalledWith('skill-proficiency')
  })

  it('matches search row size to the trigger button size', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        size="md"
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    const search = screen.getByRole('searchbox', { name: 'Search grants…' })
    expect(search.className).toContain('ui-search-bar__embedded-input--md')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )
    await expectNoAxeViolations(container)
  })

  it('renders an optional leading icon on the trigger', () => {
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        leadingIcon={<span data-testid="leading-icon" />}
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    expect(screen.getByTestId('leading-icon')).toBeInTheDocument()
  })

  it('applies fit width classes when width is fit', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        width="fit"
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Add grant' })).toHaveClass('w-fit', 'shrink-0')

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    expect(
      screen.getByRole('menu', { name: 'Add grant' }).parentElement?.parentElement,
    ).toHaveClass('ui-interactive-list__panel--fit')
  })

  it('renders a master-detail add icon trigger when triggerPresentation is addIcon', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        triggerPresentation="addIcon"
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Add trait' })
    expect(trigger).toHaveClass('ui-button--ghost', 'ui-button--icon-sm', 'shrink-0')
    expect(trigger).not.toHaveClass('w-fit')
    expect(trigger).not.toHaveTextContent('Add trait')

    await user.click(trigger)
    expect(screen.getByRole('searchbox', { name: 'Search traits…' })).toBeInTheDocument()
  })

  it('does not apply fit width classes by default', () => {
    render(
      <ButtonDropdown
        label="Add grant"
        noun={grantSearchNoun}
        groups={groups}
        items={items}
        onSelectItem={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Add grant' })).not.toHaveClass('w-fit')
  })

  it('opens a family row without selecting and shows nested leaves', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:preset:sunlight-sensitivity',
                label: 'Sunlight Sensitivity',
                groupId: 'templates',
                metadata: 'Disadvantage on attack rolls and ability checks in sunlight.',
              },
            ],
          },
        ]}
        onSelectItem={onSelectItem}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    const countCopy = buttonDropdownFamilyOptionCountCopy(1)
    await user.click(screen.getByRole('menuitem', { name: `Light Sensitivity, ${countCopy}` }))
    expect(onSelectItem).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Sunlight Sensitivity/i })).toBeInTheDocument()
  })

  it('opens directly on defaultFamilyNavId children when the menu opens', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        defaultFamilyNavId="family-nav:light-sensitivity"
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:preset:sunlight-sensitivity',
                label: 'Sunlight Sensitivity',
                groupId: 'templates',
              },
            ],
          },
          {
            kind: 'leaf',
            id: 'other-trait',
            label: 'Other trait',
            groupId: 'templates',
          },
        ]}
        onSelectItem={onSelectItem}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(onSelectItem).not.toHaveBeenCalled()
    expect(screen.getByRole('menuitem', { name: /Sunlight Sensitivity/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Other trait/i })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL }),
    ).toBeInTheDocument()
  })

  it('returns focus to search when backing out of a family view', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:preset:sunlight-sensitivity',
                label: 'Sunlight Sensitivity',
                groupId: 'templates',
              },
            ],
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    const search = screen.getByRole('searchbox', { name: 'Search traits…' })
    await user.click(
      screen.getByRole('menuitem', {
        name: `Light Sensitivity, ${buttonDropdownFamilyOptionCountCopy(1)}`,
      }),
    )
    await user.click(screen.getByRole('button', { name: BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL }))
    expect(search).toHaveFocus()
  })

  it('selects a nested leaf from search without opening the family', async () => {
    const user = userEvent.setup()
    const onSelectItem = vi.fn()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:preset:sunlight-sensitivity',
                label: 'Sunlight Sensitivity',
                groupId: 'templates',
              },
            ],
          },
        ]}
        onSelectItem={onSelectItem}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search traits…' }),
      'Sunlight Sensitivity',
    )
    await user.keyboard('{Enter}')
    expect(onSelectItem).toHaveBeenCalledWith(
      'family:light-sensitivity:preset:sunlight-sensitivity',
    )
  })

  it('does not open a disabled family row', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            disabled: true,
            disabledReason: 'Only one Light Sensitivity is allowed.',
            children: [],
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(
      screen.getByRole('menuitem', {
        name: `Light Sensitivity, ${buttonDropdownFamilyOptionCountCopy(0)}, Only one Light Sensitivity is allowed.`,
      }),
    )
    expect(
      screen.queryByRole('button', { name: BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL }),
    ).not.toBeInTheDocument()
  })

  it('expands an exact family label search into grouped children', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:generic',
                label: 'Custom configuration',
                externalLabel: 'Light Sensitivity',
                searchTerms: ['Custom configuration'],
                groupId: 'templates',
              },
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:preset:light-sensitivity',
                label: 'Light Sensitivity',
                groupId: 'templates',
              },
            ],
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search traits…' }), 'Light Sensitivity')
    expect(
      screen.getByText('Light Sensitivity', { selector: '.ui-list-group-heading__label' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('menuitem', { name: /^Light Sensitivity$/i }).length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      screen.queryByRole('menuitem', { name: /Custom configuration/i }),
    ).not.toBeInTheDocument()
  })

  it('shows custom configuration inside a family and the family label when search matches it', async () => {
    const user = userEvent.setup()
    render(
      <ButtonDropdown
        label="Add trait"
        noun={traitSearchNoun}
        groups={[{ id: 'templates', label: 'Templates' }]}
        items={[
          {
            kind: 'family',
            id: 'family-nav:light-sensitivity',
            label: 'Light Sensitivity',
            groupId: 'templates',
            children: [
              {
                kind: 'leaf',
                id: 'family:light-sensitivity:generic',
                label: 'Custom configuration',
                externalLabel: 'Light Sensitivity',
                searchTerms: ['Custom configuration'],
                groupId: 'templates',
              },
            ],
          },
        ]}
        onSelectItem={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(
      screen.getByRole('menuitem', {
        name: `Light Sensitivity, ${buttonDropdownFamilyOptionCountCopy(1)}`,
      }),
    )
    expect(screen.getByRole('menuitem', { name: /Custom configuration/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search traits…' }),
      'Custom configuration',
    )
    expect(screen.getByRole('menuitem', { name: /^Light Sensitivity$/i })).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /Custom configuration/i }),
    ).not.toBeInTheDocument()
  })
})
