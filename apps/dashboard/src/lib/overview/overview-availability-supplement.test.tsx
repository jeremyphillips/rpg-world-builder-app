/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ResultSummary } from '@/lib/data-table/overview-result-summary'

import { buildOverviewAvailabilitySupplement } from './overview-availability-supplement'

type TestFilters = { campaignAvailability: 'available' | 'unavailable' | 'all' }

describe('buildOverviewAvailabilitySupplement', () => {
  it('returns item supplements spliced into ResultSummary without nested metadata', async () => {
    const user = userEvent.setup()
    const setFilterValue = vi.fn()

    const supplement = buildOverviewAvailabilitySupplement<TestFilters>({
      scope: { unavailableCount: 1 },
      campaignAvailability: 'available',
      campaignAvailabilityFilterId: 'campaignAvailability',
      actions: { setFilterValue },
    })

    expect(supplement).not.toBeNull()
    if (!supplement || !('items' in supplement)) {
      throw new Error('expected items supplement')
    }

    render(<ResultSummary visibleCount={4} supplements={[supplement]} />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('4 results · 1 unavailable · Show')
    expect(status.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(2)
    expect(status.querySelectorAll('span.flex.min-w-0')).toHaveLength(0)

    const action = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(action).toHaveClass('ui-button--xs')
    await user.click(action)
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
