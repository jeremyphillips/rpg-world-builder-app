import { afterEach, describe, expect, it, vi } from 'vitest'

import * as memberAssignedNotification from '../../../notification/campaign-member-assigned-notification.lib'
import { publishCampaignMemberAssignedAfterAssignment } from './publish-campaign-member-assigned-after-assignment.lib'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('publishCampaignMemberAssignedAfterAssignment', () => {
  it('publishes only for initial applied outcomes', () => {
    const publishSpy = vi
      .spyOn(memberAssignedNotification, 'publishCampaignMemberAssignedNotification')
      .mockResolvedValue(undefined)

    publishCampaignMemberAssignedAfterAssignment({
      result: {
        outcome: 'applied',
        campaignId: 'camp_1',
        characterId: 'char_1',
        transition: 'initial',
      },
      membershipId: 'mem_1',
      memberUserId: 'user_1',
      actorUserId: 'user_1',
    })

    expect(publishSpy).toHaveBeenCalledOnce()
    publishSpy.mockClear()

    publishCampaignMemberAssignedAfterAssignment({
      result: {
        outcome: 'applied',
        campaignId: 'camp_1',
        characterId: 'char_1',
        transition: 'reconnect',
      },
      membershipId: 'mem_1',
      memberUserId: 'user_1',
      actorUserId: 'user_1',
    })
    expect(publishSpy).not.toHaveBeenCalled()

    for (const result of [
      { outcome: 'idempotent' as const, campaignId: 'camp_1', characterId: 'char_1' },
      { outcome: 'already_complete' as const, campaignId: 'camp_1', currentCharacterId: 'char_1' },
      { outcome: 'lost_race' as const, campaignId: 'camp_1' },
      { outcome: 'conflict' as const, campaignId: 'camp_1' },
      {
        outcome: 'integrity' as const,
        campaignId: 'camp_1',
        health: 'integrity.missing_character' as const,
      },
    ]) {
      publishCampaignMemberAssignedAfterAssignment({
        result,
        membershipId: 'mem_1',
        memberUserId: 'user_1',
        actorUserId: 'user_1',
      })
    }

    expect(publishSpy).not.toHaveBeenCalled()
  })
})
