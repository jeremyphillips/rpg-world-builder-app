/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { resolveAvailabilityVisibilitySummary } from './availability-visibility-summary.lib'
import { AvailabilityVisibilitySupplement } from './availability-visibility-supplement'

describe('AvailabilityVisibilitySupplement', () => {
  it('renders centered nowrap metadata with an xs text action', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    const summary = resolveAvailabilityVisibilitySummary({
      mode: 'available',
      unavailableCount: 2,
    })
    if (!summary) throw new Error('expected visibility summary')

    const { container } = render(
      <AvailabilityVisibilitySupplement summary={summary} onAction={onAction} />,
    )

    expect(screen.getByText('2 unavailable')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)

    const action = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(action).toHaveClass('ui-button--xs')
    await user.click(action)
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('applies fine-sm type on the count when compactCount is set', () => {
    const summary = resolveAvailabilityVisibilitySummary({
      mode: 'available',
      unavailableCount: 3,
    })
    if (!summary) throw new Error('expected visibility summary')

    render(<AvailabilityVisibilitySupplement summary={summary} onAction={vi.fn()} compactCount />)

    expect(screen.getByText('3 unavailable')).toHaveClass('text-fine-sm')
  })
})
