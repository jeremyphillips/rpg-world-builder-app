/**
 * @vitest-environment jsdom
 *
 * Production entry: InviteMemberDialog producerBoundary={ProducerBoundary} via useRunnerFormSubmit.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const mutateAsync = vi.hoisted(() => vi.fn())

vi.mock('../hooks/use-send-campaign-invite', () => ({
  useSendCampaignInvite: () => ({
    mutateAsync,
    isPending: false,
    isSuccess: false,
  }),
}))

import { InviteMemberDialog } from '../components/overview/invite-member-dialog'

describe('campaign invite runner adoption', () => {
  beforeEach(() => {
    mutateAsync.mockReset()
  })

  it('persists a valid email through the runner commit path', async () => {
    mutateAsync.mockResolvedValueOnce({ invite: { deliveryStatus: 'sent' } })
    const user = userEvent.setup()
    render(<InviteMemberDialog campaignId="camp-1" open showTrigger={false} />)

    const emailInput = screen.getByLabelText('Email address')
    await user.click(emailInput)
    await user.paste('player@example.com')
    await waitFor(() => {
      expect(emailInput).toHaveValue('player@example.com')
    })
    await user.click(screen.getByRole('button', { name: /send invitation/i }))

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith('player@example.com')
    })
  })

  it('blocks persist through producer-backed runner evaluation before persist', async () => {
    const user = userEvent.setup()
    render(<InviteMemberDialog campaignId="camp-1" open showTrigger={false} />)

    await user.click(screen.getByRole('button', { name: /send invitation/i }))

    await waitFor(() => {
      expect(mutateAsync).not.toHaveBeenCalled()
    })
  })
})
