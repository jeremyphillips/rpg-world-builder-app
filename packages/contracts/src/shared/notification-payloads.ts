import { z } from 'zod'

import type { NotificationType } from './notification-types'
import { NOTIFICATION_TYPES } from './notification-types'
import { DIRECT_MESSAGE_PREVIEW_MAX_LENGTH } from './direct-message'

export const campaignInviteReceivedPayloadSchema = z.object({
  inviteId: z.string(),
  campaignId: z.string(),
  campaignName: z.string(),
  inviterDisplayName: z.string(),
})

export const campaignInviteAcceptedPayloadSchema = z.object({
  inviteId: z.string(),
  campaignId: z.string(),
  campaignName: z.string(),
  acceptedByDisplayName: z.string(),
})

export const campaignInviteCancelledPayloadSchema = z.object({
  inviteId: z.string(),
  campaignId: z.string(),
  campaignName: z.string(),
  cancelledByDisplayName: z.string(),
})

export const campaignMemberAssignedPayloadSchema = z.object({
  campaignId: z.string(),
  campaignName: z.string(),
  membershipId: z.string(),
  characterId: z.string(),
  memberUserId: z.string(),
  memberDisplayName: z.string(),
  actorUserId: z.string(),
  actorDisplayName: z.string(),
})

export const campaignMemberRemovedPayloadSchema = z.object({
  campaignId: z.string(),
  campaignName: z.string(),
  removedByDisplayName: z.string(),
  membershipId: z.string(),
})

export const messageDirectReceivedPayloadSchema = z.object({
  conversationId: z.string(),
  messageId: z.string(),
  senderDisplayName: z.string(),
  preview: z.string().max(DIRECT_MESSAGE_PREVIEW_MAX_LENGTH),
  unreadMessageCount: z.number().int().positive(),
  /** Recipient-visible shared campaigns with the sender at publish time. */
  campaignIds: z.array(z.string()),
})

export const NOTIFICATION_PAYLOAD_SCHEMAS = {
  'campaign.invite.received': campaignInviteReceivedPayloadSchema,
  'campaign.invite.cancelled': campaignInviteCancelledPayloadSchema,
  'campaign.invite.accepted': campaignInviteAcceptedPayloadSchema,
  'campaign.member.assigned': campaignMemberAssignedPayloadSchema,
  'campaign.member.removed': campaignMemberRemovedPayloadSchema,
  'message.direct.received': messageDirectReceivedPayloadSchema,
} as const satisfies Record<NotificationType, z.ZodType>

export type NotificationPayloadByType = {
  [K in NotificationType]: z.infer<(typeof NOTIFICATION_PAYLOAD_SCHEMAS)[K]>
}

export function notificationPayloadSchemaForType<T extends NotificationType>(
  type: T,
): (typeof NOTIFICATION_PAYLOAD_SCHEMAS)[T] {
  return NOTIFICATION_PAYLOAD_SCHEMAS[type]
}

export const notificationPayloadSchemaKeys = NOTIFICATION_TYPES
