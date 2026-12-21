/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ResultSummary } from '@/lib/data-table/overview-result-summary'

import { buildOverlayFailureAvailabilitySupplement } from './content-overview-availability-ui.lib'

type TestFilters = { campaignAvailability: 'available' | 'unavailable' | 'all' }

describe('buildOverlayFailureAvailabilitySupplement', () => {
  it('returns shared availability items with compact xs chrome', async () => {
    const user = userEvent.setup()
    const setFilterValue = vi.fn()

    const supplement = buildOverlayFailureAvailabilitySupplement<TestFilters>({
      hiddenOverlayFailureCount: 2,
      campaignAvailability: 'unavailable',
      campaignAvailabilityFilterId: 'campaignAvailability',
      actions: { setFilterValue },
    })

    expect(supplement).not.toBeNull()
    if (!supplement || !('items' in supplement)) {
      throw new Error('expected items supplement')
    }

    render(<ResultSummary visibleCount={0} supplements={[supplement]} />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(
      '0 results · 2 unresolved overlay rows hidden by this filter · Show all',
    )
    expect(status.querySelectorAll('span.flex.min-w-0')).toHaveLength(0)

    const action = screen.getByRole('button', {
      name: 'Show all campaign availability including unresolved overlays',
    })
    expect(action).toHaveClass('ui-button--xs')
    await user.click(action)
    expect(setFilterValue).toHaveBeenCalledWith('campaignAvailability', 'all', {
      history: 'push',
    })
  })

  it('returns null when overlay failures are not hidden', () => {
    expect(
      buildOverlayFailureAvailabilitySupplement<TestFilters>({
        hiddenOverlayFailureCount: 1,
        campaignAvailability: 'available',
        campaignAvailabilityFilterId: 'campaignAvailability',
        actions: { setFilterValue: vi.fn() },
      }),
    ).toBeNull()
  })
})
