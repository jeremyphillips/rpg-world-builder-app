import { describe, expect, it, vi } from 'vitest'

import type { CampaignInvite } from '@rpg/contracts'

import { expireInviteIfNeeded, isInvitePastExpiry } from './campaign-invite.lib'
import * as repository from './campaign-invite.repository'

describe('expireInviteIfNeeded', () => {
  const baseInvite = {
    id: 'invite_1',
    campaignId: 'camp_1',
    email: 'player@example.com',
    normalizedEmail: 'player@example.com',
    deliveryStatus: 'sent',
    tokenHash: 'a'.repeat(64),
    invitedByUserId: 'user_owner',
    deliveryAttempts: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  } satisfies Partial<CampaignInvite>

  it('expires only pending invites that are past expiry', async () => {
    const expiredInvite: CampaignInvite = {
      ...baseInvite,
      status: 'pending',
      expiresAt: '2020-01-01T00:00:00.000Z',
    }
    const markSpy = vi.spyOn(repository, 'markInviteExpired').mockResolvedValue({
      ...expiredInvite,
      status: 'expired',
    })

    const result = await expireInviteIfNeeded(expiredInvite)

    expect(markSpy).toHaveBeenCalledWith(expiredInvite.id)
    expect(result.status).toBe('expired')
    markSpy.mockRestore()
  })

  it('does not expire accepted invites even when past expiry', async () => {
    const acceptedInvite: CampaignInvite = {
      ...baseInvite,
      status: 'accepted',
      acceptedByUserId: 'user_player',
      acceptedAt: '2026-01-02T00:00:00.000Z',
      expiresAt: '2020-01-01T00:00:00.000Z',
    }
    const markSpy = vi.spyOn(repository, 'markInviteExpired')

    const result = await expireInviteIfNeeded(acceptedInvite)

    expect(markSpy).not.toHaveBeenCalled()
    expect(result).toBe(acceptedInvite)
    markSpy.mockRestore()
  })
})

describe('isInvitePastExpiry', () => {
  it('detects past expiry', () => {
    expect(
      isInvitePastExpiry('2020-01-01T00:00:00.000Z', new Date('2026-01-01T00:00:00.000Z')),
    ).toBe(true)
  })
})
