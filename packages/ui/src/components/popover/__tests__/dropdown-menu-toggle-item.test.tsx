/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuToggleItem,
} from '../index'

describe('DropdownMenuToggleItem', () => {
  it('keeps the menu open and forwards switch changes', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()

    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuToggleItem
            label="Available in campaign"
            checked={false}
            onCheckedChange={onCheckedChange}
          />
        </DropdownMenuContent>
      </DropdownMenu>,
    )

    const toggle = screen.getByRole('switch', { name: 'Available in campaign' })
    await user.click(toggle)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })
})
