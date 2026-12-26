/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { buildAvailabilityCountSupplement } from './availability-count-supplement'

describe('buildAvailabilityCountSupplement', () => {
  it('omits the line when every item in scope is available', () => {
    const { container } = render(
      <>
        {buildAvailabilityCountSupplement({
          scope: { availableCount: 2, unavailableCount: 0 },
          mode: 'available',
          onModeChange: vi.fn(),
        })}
      </>,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders unavailable count with Show while hiding unavailable rows', () => {
    render(
      <>
        {buildAvailabilityCountSupplement({
          scope: { availableCount: 2, unavailableCount: 1 },
          mode: 'available',
          onModeChange: vi.fn(),
        })}
      </>,
    )

    expect(screen.getByText(/1 unavailable/)).toBeInTheDocument()
    const showAction = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(showAction).toBeInTheDocument()
    expect(showAction).toHaveClass('ui-button--xs')
  })

  it('renders Hide when unavailable rows are revealed', async () => {
    const user = userEvent.setup()
    const onModeChange = vi.fn()

    const { rerender } = render(
      <>
        {buildAvailabilityCountSupplement({
          scope: { availableCount: 2, unavailableCount: 1 },
          mode: 'available',
          onModeChange,
        })}
      </>,
    )

    await user.click(screen.getByRole('button', { name: 'Show all campaign availability states' }))
    expect(onModeChange).toHaveBeenCalledWith('all')

    rerender(
      <>
        {buildAvailabilityCountSupplement({
          scope: { availableCount: 2, unavailableCount: 1 },
          mode: 'all',
          onModeChange,
        })}
      </>,
    )

    expect(screen.getByText(/1 unavailable/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Hide unavailable items' }))
    expect(onModeChange).toHaveBeenCalledWith('available')
  })
})
