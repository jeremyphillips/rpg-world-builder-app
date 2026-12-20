/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { buildOverviewAvailabilitySupplement } from './overview-availability-supplement'

type TestFilters = { campaignAvailability: 'available' | 'unavailable' | 'all' }

describe('buildOverviewAvailabilitySupplement', () => {
  it('returns a content supplement owned by AvailabilityVisibilitySupplement', async () => {
    const user = userEvent.setup()
    const setFilterValue = vi.fn()

    const supplement = buildOverviewAvailabilitySupplement<TestFilters>({
      scope: { unavailableCount: 1 },
      campaignAvailability: 'available',
      campaignAvailabilityFilterId: 'campaignAvailability',
      actions: { setFilterValue },
    })

    expect(supplement).not.toBeNull()
    if (!supplement || !('content' in supplement)) {
      throw new Error('expected content supplement')
    }

    render(<>{supplement.content}</>)

    expect(screen.getByText('1 unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all campaign availability states' }))
    expect(setFilterValue).toHaveBeenCalledWith('campaignAvailability', 'all', {
      history: 'push',
    })
  })

  it('omits the supplement when every scoped row is available', () => {
    expect(
      buildOverviewAvailabilitySupplement<TestFilters>({
        scope: { unavailableCount: 0 },
        campaignAvailability: 'available',
        campaignAvailabilityFilterId: 'campaignAvailability',
        actions: { setFilterValue: vi.fn() },
      }),
    ).toBeNull()
  })
})
