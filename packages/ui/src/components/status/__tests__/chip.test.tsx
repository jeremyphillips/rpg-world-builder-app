import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations } from '@rpg/ui/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { cn } from '../../../lib/utils'
import { Chip } from '../chip.client'

describe('Chip', () => {
  it('selectable unselected renders a button with aria-checked false', () => {
    render(
      <Chip mode="selectable" selected={false} onSelectedChange={vi.fn()}>
        Option
      </Chip>,
    )
    expect(screen.getByRole('checkbox', { name: 'Option' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    const option = screen.getByRole('checkbox', { name: 'Option' })
    expect(option).toHaveClass('ui-pill', 'ui-chip', 'ui-chip--interactive')
    expect(option).not.toHaveClass('ui-focus-ring')
  })

  it('selectable selected renders check icon and aria-checked true', () => {
    render(
      <Chip mode="selectable" selected onSelectedChange={vi.fn()}>
        Selected
      </Chip>,
    )
    const button = screen.getByRole('checkbox', { name: 'Selected' })
    expect(button).toHaveAttribute('aria-checked', 'true')
    expect(button).toHaveClass('ui-chip--selected')
    expect(button.querySelector('svg')).toBeInTheDocument()
  })

  it('calls onSelectedChange when toggled', async () => {
    const onSelectedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Chip mode="selectable" selected={false} onSelectedChange={onSelectedChange}>
        Toggle
      </Chip>,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Toggle' }))
    expect(onSelectedChange).toHaveBeenCalledWith(true)
  })

  it('removable sm uses compact chip scale with expanded remove hit target', () => {
    render(
      <Chip mode="removable" size="sm" removeLabel="Remove Tag" onRemove={vi.fn()}>
        Tag
      </Chip>,
    )
    const chip = screen.getByText('Tag').closest('.ui-chip')
    expect(chip).toHaveClass(
      'ui-pill',
      'ui-chip',
      'ui-chip--sm',
      'ui-chip--removable',
      'ui-chip--removable-sm',
    )
    expect(chip).not.toHaveClass('ui-border--default')
    const remove = screen.getByRole('button', { name: 'Remove Tag' })
    expect(remove).toHaveClass('ui-chip__remove', 'ui-chip__remove--sm')
    expect(remove).not.toHaveClass('ui-focus-ring')
    expect(remove.querySelector('svg')).toHaveClass('ui-icon--owner')
    expect(remove).not.toHaveClass('ui-compact-control', 'ui-chip')
  })

  it('keeps the xs removable shell at the compact control height', () => {
    render(
      <Chip mode="removable" size="xs" removeLabel="Remove Tag" onRemove={vi.fn()}>
        Tag
      </Chip>,
    )
    const chip = screen.getByText('Tag').closest('.ui-chip')
    expect(chip).toHaveClass('ui-chip--xs', 'ui-chip--removable-xs')
    const remove = screen.getByRole('button', { name: 'Remove Tag' })
    expect(remove).toHaveClass('ui-chip__remove--xs', 'ui-chip__remove')
    expect(remove).not.toHaveClass('ui-compact-control', 'ui-chip')
  })

  it('removable calls onRemove from dismiss button', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(
      <Chip mode="removable" size="md" removeLabel="Remove Dagger" onRemove={onRemove}>
        Dagger
      </Chip>,
    )

    await user.click(screen.getByRole('button', { name: 'Remove Dagger' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('keeps chip state and size independently mergeable', () => {
    const together = cn(
      'ui-chip--sm',
      'ui-chip--interactive',
      'ui-chip--selected',
      'ui-chip--removable-sm',
    )
    expect(together).toContain('ui-chip--sm')
    expect(together).toContain('ui-chip--interactive')
    expect(together).toContain('ui-chip--selected')
    expect(together).toContain('ui-chip--removable-sm')
    expect(cn('ui-chip--sm', 'ui-chip--md')).toBe('ui-chip--md')
    expect(cn('ui-chip__remove--sm', 'ui-chip__remove--md')).toBe('ui-chip__remove--md')
    expect(cn('ui-chip--sm', 'ui-chip__remove--sm')).toBe('ui-chip--sm ui-chip__remove--sm')
  })

  it('has no accessibility violations for selectable chip', async () => {
    const { container } = render(
      <Chip mode="selectable" selected onSelectedChange={vi.fn()}>
        Value
      </Chip>,
    )
    await expectNoAxeViolations(container)
  })

  it('has no accessibility violations for removable chip', async () => {
    const { container } = render(
      <Chip mode="removable" size="md" removeLabel="Remove Dagger" onRemove={vi.fn()}>
        Dagger
      </Chip>,
    )
    await expectNoAxeViolations(container)
  })
})
