import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { ContentCampaignAvailabilityAction } from './content-campaign-availability-action'
import {
  CAMPAIGN_ACCESS_AVAILABLE_LABEL,
  CAMPAIGN_ACCESS_PLAYER_ACCESS_PRESERVED_HINT,
  CAMPAIGN_ACCESS_SECTION_LEGEND,
} from '../campaign-access-labels'
import { CAMPAIGN_ACCESS_TABLE_UNAVAILABLE_LABEL } from '../campaign-access-table-labels'

describe('ContentCampaignAvailabilityAction', () => {
  it('renders available state copy and helper text', () => {
    render(<ContentCampaignAvailabilityAction available onAvailableChange={vi.fn()} />)

    expect(screen.getByText(CAMPAIGN_ACCESS_SECTION_LEGEND)).toBeInTheDocument()
    expect(screen.getByText(CAMPAIGN_ACCESS_AVAILABLE_LABEL)).toBeInTheDocument()
    expect(
      screen.getByText(
        'Controls whether this content can be discovered and selected in this campaign.',
      ),
    ).toBeInTheDocument()
  })

  it('renders unavailable state with warning label and preserved-access helper', () => {
    render(<ContentCampaignAvailabilityAction available={false} onAvailableChange={vi.fn()} />)

    const unavailableLabel = screen.getByText(CAMPAIGN_ACCESS_TABLE_UNAVAILABLE_LABEL)
    expect(unavailableLabel.closest('.ui-status-label--inactive')).toBeTruthy()
    expect(unavailableLabel.closest('.ui-status-label--sm')).toBeTruthy()
    expect(screen.getByText(CAMPAIGN_ACCESS_PLAYER_ACCESS_PRESERVED_HINT)).toBeInTheDocument()
    expect(document.querySelector('[data-icon="circle-slash"]')).toBeInTheDocument()
  })

  it('renders available state with StatusDot sm sizing', () => {
    const { container } = render(
      <ContentCampaignAvailabilityAction available onAvailableChange={vi.fn()} />,
    )

    const dot = container.querySelector('[aria-hidden="true"].size-2.rounded-full')
    expect(dot).toBeInTheDocument()
    expect(dot).toHaveClass('bg-semantic-success')
  })

  it('calls onAvailableChange when the switch is toggled', async () => {
    const user = userEvent.setup()
    const onAvailableChange = vi.fn()

    render(<ContentCampaignAvailabilityAction available onAvailableChange={onAvailableChange} />)

    await user.click(
      screen.getByRole('switch', {
        name: `${CAMPAIGN_ACCESS_AVAILABLE_LABEL} in this campaign`,
      }),
    )

    expect(onAvailableChange).toHaveBeenCalledWith(false)
  })

  itAxe('has no axe violations', async () => {
    const { container } = render(
      <ContentCampaignAvailabilityAction available onAvailableChange={vi.fn()} />,
    )

    await expectNoAxeViolations(container)
  })
})
