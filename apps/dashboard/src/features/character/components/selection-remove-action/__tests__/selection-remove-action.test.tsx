import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { SelectionRemoveAction } from '../selection-remove-action'
import { formatSelectionRemoveLabel } from '../selection-remove-action.lib'

describe('SelectionRemoveAction', () => {
  it('renders an icon remove action with a default aria label', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()

    render(<SelectionRemoveAction itemLabel="Stealth" onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: formatSelectionRemoveLabel('Stealth') }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <SelectionRemoveAction itemLabel="DEX · Dexterity" onRemove={vi.fn()} />,
    )

    await expectNoAxeViolations(container)
  })
})
