import type { CompleteCampaignCharacterAssignmentResult } from '@rpg/contracts'

import { publishCampaignMemberAssignedNotification } from '../../../notification/campaign-member-assigned-notification.lib'

export function publishCampaignMemberAssignedAfterAssignment(input: {
  result: CompleteCampaignCharacterAssignmentResult
  membershipId: string
  memberUserId: string
  actorUserId: string
}): void {
  if (input.result.outcome !== 'applied' || input.result.transition !== 'initial') {
    return
  }

  void publishCampaignMemberAssignedNotification({
    campaignId: input.result.campaignId,
    membershipId: input.membershipId,
    characterId: input.result.characterId,
    memberUserId: input.memberUserId,
    actorUserId: input.actorUserId,
  }).catch((error) => {
    console.error('Failed to publish campaign member assigned notification.', error)
  })
}
