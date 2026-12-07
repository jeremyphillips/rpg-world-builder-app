import type { ClientSession } from 'mongoose'

import type {
  AcceptCampaignInviteResult,
  CampaignInvite,
  CampaignInviteAuthenticatedResolution,
  CampaignInvitePublicResolution,
} from '@rpg/contracts'

import { HttpError } from '../../lib/http-error'
import { areMongoTransactionsEnabled, runInTransaction } from '../../lib/mongo-transaction'
import { createOrConfirmPlayerMembership } from '../campaign'
import { publishCampaignInviteAcceptedNotification } from '../notification'
import { maskInvitedEmail, normalizeInviteEmail } from './campaign-invite.lib'
import { findInviteById, markInviteAccepted } from './campaign-invite.repository'
import {
  loadCampaignName,
  loadInviteForAuthenticatedAction,
  loadInviteForTokenAction,
  loadInviterDisplayName,
} from './campaign-invite-service.lib'

export type AcceptCampaignInviteInput = {
  rawToken: string
  userId: string
  userEmail: string
}

export type AcceptCampaignInviteByIdInput = {
  inviteId: string
  userId: string
  userEmail: string
}

export type { AcceptCampaignInviteResult }

function assertInviteAcceptable(currentInvite: CampaignInvite): void {
  if (currentInvite.status === 'revoked') {
    throw new HttpError(410, 'revoked', 'This invitation has been revoked.')
  }
  if (currentInvite.status === 'expired') {
    throw new HttpError(410, 'expired', 'This invitation has expired.')
  }
  if (currentInvite.status !== 'pending' && currentInvite.status !== 'accepted') {
    throw new HttpError(409, 'conflict', 'Invitation cannot be accepted in its current state.')
  }
}

function assertInviteEmailMatches(currentInvite: CampaignInvite, userEmail: string): void {
  const { normalizedEmail } = normalizeInviteEmail(userEmail)
  if (normalizedEmail !== currentInvite.normalizedEmail) {
    throw new HttpError(
      403,
      'email_mismatch',
      'Sign in with the email address that received this invitation.',
    )
  }
}

function assertInviteAcceptedByUser(currentInvite: CampaignInvite, userId: string): void {
  if (
    currentInvite.status === 'accepted' &&
    currentInvite.acceptedByUserId &&
    currentInvite.acceptedByUserId !== userId
  ) {
    throw new HttpError(409, 'conflict', 'This invitation was already accepted by another user.')
  }
}

function assertRelationshipTransactionsEnabled(): void {
  if (!areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Campaign relationship writes require MongoDB transactions.',
    )
  }
}

async function resolveAcceptedInviteAfterPendingUpdate({
  inviteId,
  userId,
  joinedAt,
  sourceInviteId,
  session,
}: {
  inviteId: string
  userId: string
  joinedAt: Date
  sourceInviteId: string
  session: ClientSession
}): Promise<CampaignInvite> {
  const accepted = await markInviteAccepted(inviteId, userId, joinedAt, { session })
  if (accepted) {
    await createOrConfirmPlayerMembership({
      campaignId: accepted.campaignId,
      userId,
      joinedAt,
      sourceInviteId,
      session,
    })
    return accepted
  }

  const refreshed = await findInviteById(inviteId, { session })
  if (
    refreshed?.status === 'accepted' &&
    refreshed.acceptedByUserId === userId &&
    refreshed.campaignId
  ) {
    await createOrConfirmPlayerMembership({
      campaignId: refreshed.campaignId,
      userId,
      joinedAt,
      sourceInviteId: refreshed.id,
      session,
    })
    return refreshed
  }

  throw new HttpError(409, 'conflict', 'Invitation cannot be accepted in its current state.')
}

export async function acceptCampaignInviteForUser(
  currentInvite: CampaignInvite,
  input: { userId: string; userEmail: string },
): Promise<AcceptCampaignInviteResult> {
  assertInviteAcceptedByUser(currentInvite, input.userId)

  if (currentInvite.status === 'accepted' && currentInvite.acceptedByUserId === input.userId) {
    return { inviteId: currentInvite.id, campaignId: currentInvite.campaignId }
  }

  assertRelationshipTransactionsEnabled()

  const acceptedAt = new Date()

  const accepted = await runInTransaction(async (session) =>
    resolveAcceptedInviteAfterPendingUpdate({
      inviteId: currentInvite.id,
      userId: input.userId,
      joinedAt: acceptedAt,
      sourceInviteId: currentInvite.id,
      session,
    }),
  )

  void publishCampaignInviteAcceptedNotification({
    invite: accepted,
    acceptedByUserId: input.userId,
  }).catch((error) => {
    console.error('Failed to publish campaign invite accepted notification.', error)
  })

  return { inviteId: accepted.id, campaignId: accepted.campaignId }
}

export async function resolveCampaignInviteByToken(
  rawToken: string,
): Promise<CampaignInvitePublicResolution> {
  const currentInvite = await loadInviteForTokenAction(rawToken)
  const [campaignName, inviterName] = await Promise.all([
    loadCampaignName(currentInvite.campaignId),
    loadInviterDisplayName(currentInvite.invitedByUserId),
  ])

  return {
    campaignId: currentInvite.campaignId,
    campaignName,
    inviterDisplayName: inviterName,
    invitedEmail: currentInvite.email,
    invitedEmailMasked: maskInvitedEmail(currentInvite.email),
    status: currentInvite.status,
    expiresAt: currentInvite.expiresAt,
  }
}

export async function resolveCampaignInviteById(
  inviteId: string,
  userEmail: string,
): Promise<CampaignInviteAuthenticatedResolution> {
  const currentInvite = await loadInviteForAuthenticatedAction(inviteId, userEmail)
  const [campaignName, inviterName] = await Promise.all([
    loadCampaignName(currentInvite.campaignId),
    loadInviterDisplayName(currentInvite.invitedByUserId),
  ])

  return {
    inviteId: currentInvite.id,
    campaignId: currentInvite.campaignId,
    campaignName,
    inviterDisplayName: inviterName,
    status: currentInvite.status,
    expiresAt: currentInvite.expiresAt,
  }
}

export async function acceptCampaignInvite(
  input: AcceptCampaignInviteInput,
): Promise<AcceptCampaignInviteResult> {
  const currentInvite = await loadInviteForTokenAction(input.rawToken)
  assertInviteAcceptable(currentInvite)
  assertInviteEmailMatches(currentInvite, input.userEmail)
  return acceptCampaignInviteForUser(currentInvite, {
    userId: input.userId,
    userEmail: input.userEmail,
  })
}

export async function acceptCampaignInviteById(
  input: AcceptCampaignInviteByIdInput,
): Promise<AcceptCampaignInviteResult> {
  const currentInvite = await loadInviteForAuthenticatedAction(input.inviteId, input.userEmail)
  assertInviteAcceptable(currentInvite)
  return acceptCampaignInviteForUser(currentInvite, {
    userId: input.userId,
    userEmail: input.userEmail,
  })
}
