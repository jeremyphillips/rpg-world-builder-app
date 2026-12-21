import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations } from '@rpg/ui/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { OptionalDisclosureAction } from '../optional-disclosure-action.client'

describe('OptionalDisclosureAction', () => {
  it('renders standalone add styling', () => {
    render(
      <OptionalDisclosureAction
        action="add"
        placement="standalone"
        fieldSize="sm"
        aria-label="Add note"
        onClick={vi.fn()}
      >
        Add note
      </OptionalDisclosureAction>,
    )

    const button = screen.getByRole('button', { name: 'Add note' })
    expect(button).toHaveClass(
      'ui-button',
      'ui-button--text',
      'ui-button--sm',
      'ui-button--content-align-start',
      'shrink-0',
    )
    expect(button).not.toHaveClass(
      'text-foreground',
      'text-action-standalone',
      'font-body-emphasis',
      'hover:bg-accent',
    )
  })

  it('renders inline clear styling and invokes click', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(
      <OptionalDisclosureAction
        action="clear"
        placement="inlineWithLabel"
        fieldSize="xs"
        aria-label="Remove note"
        onClick={onClick}
      >
        Remove
      </OptionalDisclosureAction>,
    )

    const button = screen.getByRole('button', { name: 'Remove note' })
    expect(button).toHaveClass('ui-button', 'ui-button--text', 'ui-button--xs', 'shrink-0')
    expect(button).not.toHaveClass(
      'text-foreground',
      'text-action-standalone',
      'font-body-emphasis',
    )
    await user.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('passes axe for representative actions', async () => {
    const { container } = render(
      <div>
        <OptionalDisclosureAction
          action="edit"
          placement="inlineWithLabel"
          fieldSize="md"
          aria-label="Edit summary"
          onClick={vi.fn()}
        >
          Edit
        </OptionalDisclosureAction>
        <OptionalDisclosureAction
          action="clear"
          placement="standalone"
          fieldSize="md"
          aria-label="Clear summary"
          onClick={vi.fn()}
        >
          Clear
        </OptionalDisclosureAction>
      </div>,
    )
    await expectNoAxeViolations(container)
  })
})
