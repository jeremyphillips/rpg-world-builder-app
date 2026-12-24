import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import {
  createFakeEmailProvider,
  resetFakeEmailSentMessages,
  setFakeEmailSendResult,
} from '../../services/email/providers/fake-email.provider'
import { setEmailProviderForTests } from '../../services/email/email.service'
import { seedCampaignMembership } from '../../test/helpers/campaign-membership'
import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { deliverCampaignInviteEmail } from './campaign-invite-delivery'
import {
  acceptCampaignInvite,
  sendCampaignInvite,
  shareCampaignInviteLink,
} from './campaign-invite.service'
import {
  expireInviteIfNeeded,
  computeInviteExpiresAt,
  isInvitePastExpiry,
} from './campaign-invite.lib'
import {
  createInviteRecord,
  findActiveInviteByCampaignAndEmail,
  listPendingInvitesByNormalizedEmail,
  markInviteAccepted,
  readInviteLeanById,
} from './campaign-invite.repository'
import { revokeCampaignInvite } from './manage-campaign-invite.service'
import { CampaignInviteModel } from './campaign-invite.model'
import { generateInviteToken, hashInviteToken } from './campaign-invite-token'
import { toCampaignInvite } from './to-campaign-invite'

useIntegrationDb()

beforeAll(async () => {
  await CampaignInviteModel.init()
})

afterEach(() => {
  setEmailProviderForTests(undefined)
  resetFakeEmailSentMessages()
})

function extractTokenFromInviteUrl(url: string): string {
  const match = url.match(/\/campaign-invites\/([0-9a-f]{64})/)
  if (!match?.[1]) {
    throw new Error('Invite token not found in invite URL.')
  }
  return match[1]
}

describe('campaign invite implicit state machine proofs (R1–R4)', () => {
  describe('R1 — accepted invite past expiresAt recovery resend', () => {
    it('keeps accepted status and rejects resend with duplicate-key conflict, not invite_already_accepted', async () => {
      const provider = createFakeEmailProvider()
      const player = await makeTestUser({ email: 'r1-recovery@example.com' })
      const { id: campaignId, owner } = await makeTestCampaign()

      const invite = await createInviteRecord({
        campaignId,
        email: player.email,
        normalizedEmail: player.email,
        tokenHash: hashInviteToken(generateInviteToken()),
        expiresAt: computeInviteExpiresAt(),
        invitedByUserId: owner.id,
      })

      await seedCampaignMembership({
        campaignId,
        userId: player.id,
        campaignRole: 'pc',
      })

      const accepted = await markInviteAccepted(invite.id, player.id, new Date())
      expect(accepted?.status).toBe('accepted')

      await CampaignInviteModel.findByIdAndUpdate(invite.id, {
        $set: { expiresAt: new Date(Date.now() - 60_000) },
      })

      const activeBeforeResend = await findActiveInviteByCampaignAndEmail(campaignId, player.email)
      expect(activeBeforeResend).toMatchObject({ id: invite.id, status: 'accepted' })
      expect(isInvitePastExpiry(activeBeforeResend!.expiresAt)).toBe(true)

      await expect(
        createInviteRecord({
          campaignId,
          email: player.email,
          normalizedEmail: player.email,
          tokenHash: hashInviteToken(generateInviteToken()),
          expiresAt: computeInviteExpiresAt(),
          invitedByUserId: owner.id,
        }),
      ).rejects.toMatchObject({ code: 11000 })

      await expect(
        sendCampaignInvite({
          campaignId,
          email: player.email,
          invitedByUserId: owner.id,
          provider,
        }),
      ).rejects.toMatchObject({ code: 11000 })

      const refreshed = await readInviteLeanById(invite.id)
      expect(refreshed?.status).toBe('accepted')
      expect(
        await CampaignInviteModel.countDocuments({ campaignId, normalizedEmail: player.email }),
      ).toBe(1)
    })
  })

  describe('R2 — delivery on terminal admission status', () => {
    it('updates delivery fields on an accepted invite', async () => {
      const provider = createFakeEmailProvider()
      setEmailProviderForTests(provider)
      const { id: campaignId, owner } = await makeTestCampaign({ name: 'R2 Accepted' })
      const player = await makeTestUser({ email: 'r2-accepted@example.com' })
      const rawToken = generateInviteToken()

      const invite = await createInviteRecord({
        campaignId,
        email: player.email,
        normalizedEmail: player.email,
        tokenHash: hashInviteToken(rawToken),
        expiresAt: computeInviteExpiresAt(),
        invitedByUserId: owner.id,
      })

      await acceptCampaignInvite({
        rawToken,
        userId: player.id,
        userEmail: player.email,
      })

      const before = await readInviteLeanById(invite.id)
      expect(before?.deliveryStatus).toBe('pending')

      const outcome = await deliverCampaignInviteEmail({
        inviteId: invite.id,
        campaignName: 'R2 Accepted',
        inviterName: owner.displayName ?? 'Owner',
        recipientEmail: player.email,
        rawToken: generateInviteToken(),
        provider,
      })

      expect(outcome).toBe('sent')

      const after = await readInviteLeanById(invite.id)
      expect(after).toMatchObject({
        status: 'accepted',
        deliveryStatus: 'sent',
        deliveryAttempts: 1,
      })
      expect(after?.sentAt).toBeInstanceOf(Date)
    })

    it('updates delivery fields on a revoked invite', async () => {
      const provider = setFakeEmailSendResult({ ok: false, errorCode: 'smtp_send_failed' })
      setEmailProviderForTests(provider)
      const { id: campaignId, owner } = await makeTestCampaign({ name: 'R2 Revoked' })

      const sent = await sendCampaignInvite({
        campaignId,
        email: 'r2-revoked@example.com',
        invitedByUserId: owner.id,
        provider,
      })

      await revokeCampaignInvite({
        campaignId,
        inviteId: sent.invite.id,
        revokedByUserId: owner.id,
      })

      const outcome = await deliverCampaignInviteEmail({
        inviteId: sent.invite.id,
        campaignName: 'R2 Revoked',
        inviterName: owner.displayName ?? 'Owner',
        recipientEmail: 'r2-revoked@example.com',
        rawToken: generateInviteToken(),
        provider,
      })

      expect(outcome).toBe('failed')

      const after = await readInviteLeanById(sent.invite.id)
      expect(after).toMatchObject({
        status: 'revoked',
        deliveryStatus: 'failed',
        deliveryErrorCode: 'smtp_send_failed',
        deliveryAttempts: expect.any(Number),
      })
      expect(after!.deliveryAttempts).toBeGreaterThan(0)
    })
  })

  describe('R3 — lazy expiry vs accept', () => {
    it('throws 500 from expireInviteIfNeeded when markInviteExpired loses CAS to accept', async () => {
      const { id: campaignId, owner } = await makeTestCampaign()
      const player = await makeTestUser({ email: 'r3-expire-cas@example.com' })
      const rawToken = generateInviteToken()
      const invite = await createInviteRecord({
        campaignId,
        email: player.email,
        normalizedEmail: player.email,
        tokenHash: hashInviteToken(rawToken),
        expiresAt: computeInviteExpiresAt(),
        invitedByUserId: owner.id,
      })

      const pendingLean = await readInviteLeanById(invite.id)
      expect(pendingLean?.status).toBe('pending')
      const pendingSnapshot = toCampaignInvite(pendingLean!)

      await acceptCampaignInvite({
        rawToken,
        userId: player.id,
        userEmail: player.email,
      })

      pendingSnapshot.expiresAt = new Date(Date.now() - 60_000).toISOString()

      await expect(expireInviteIfNeeded(pendingSnapshot)).rejects.toMatchObject({
        status: 500,
        code: 'internal_error',
      })
    })

    it('fails the whole pending list when one stale row cannot be expired (Promise.all)', async () => {
      const player = await makeTestUser({ email: 'r3-list-fail@example.com' })
      const owner = await makeTestUser({ email: 'r3-list-owner@example.com' })
      const { id: campaignA } = await makeTestCampaign({ owner, name: 'R3 A' })
      const { id: campaignB } = await makeTestCampaign({ owner, name: 'R3 B' })
      const pastExpiry = new Date(Date.now() - 60_000)

      const racingInvite = await createInviteRecord({
        campaignId: campaignA,
        email: player.email,
        normalizedEmail: player.email,
        tokenHash: hashInviteToken(generateInviteToken()),
        expiresAt: pastExpiry,
        invitedByUserId: owner.id,
      })

      await createInviteRecord({
        campaignId: campaignB,
        email: player.email,
        normalizedEmail: player.email,
        tokenHash: hashInviteToken(generateInviteToken()),
        expiresAt: pastExpiry,
        invitedByUserId: owner.id,
      })

      const pendingRows = await listPendingInvitesByNormalizedEmail(player.email)
      expect(pendingRows).toHaveLength(2)

      await CampaignInviteModel.findByIdAndUpdate(racingInvite.id, {
        status: 'accepted',
        acceptedByUserId: player.id,
        acceptedAt: new Date(),
      })

      await seedCampaignMembership({
        campaignId: campaignA,
        userId: player.id,
        campaignRole: 'pc',
      })

      await expect(
        Promise.all(pendingRows.map((row) => expireInviteIfNeeded(row))),
      ).rejects.toMatchObject({ status: 500, code: 'internal_error' })
    })
  })

  describe('R4 — concurrent send and share-link rotation', () => {
    it('allows only one concurrent first-time send; the other hits duplicate-key conflict', async () => {
      const provider = createFakeEmailProvider()
      const { id: campaignId, owner } = await makeTestCampaign()

      const results = await Promise.allSettled([
        sendCampaignInvite({
          campaignId,
          email: 'r4-concurrent-send@example.com',
          invitedByUserId: owner.id,
          provider,
        }),
        sendCampaignInvite({
          campaignId,
          email: 'r4-concurrent-send@example.com',
          invitedByUserId: owner.id,
          provider,
        }),
      ])

      const fulfilled = results.filter((r) => r.status === 'fulfilled')
      const rejected = results.filter((r) => r.status === 'rejected')
      expect(fulfilled).toHaveLength(1)
      expect(rejected).toHaveLength(1)
      const rejectedResult = rejected[0]
      expect(rejectedResult?.status).toBe('rejected')
      if (rejectedResult?.status === 'rejected') {
        expect(rejectedResult.reason).toMatchObject({ code: 11000 })
      }

      const rows = await CampaignInviteModel.find({
        campaignId,
        normalizedEmail: 'r4-concurrent-send@example.com',
      })
      expect(rows).toHaveLength(1)
      expect(rows[0]?.status).toBe('pending')
    })

    it('rotates twice under concurrent share-link; last token hash wins in persistence', async () => {
      const provider = createFakeEmailProvider()
      setEmailProviderForTests(provider)
      const { id: campaignId, owner } = await makeTestCampaign()

      const sent = await sendCampaignInvite({
        campaignId,
        email: 'r4-concurrent-share@example.com',
        invitedByUserId: owner.id,
        provider,
      })

      await CampaignInviteModel.findByIdAndUpdate(
        sent.invite.id,
        { $set: { updatedAt: new Date(Date.now() - 61_000) } },
        { timestamps: false },
      )

      const [first, second] = await Promise.all([
        shareCampaignInviteLink({
          campaignId,
          inviteId: sent.invite.id,
          invitedByUserId: owner.id,
          provider,
        }),
        shareCampaignInviteLink({
          campaignId,
          inviteId: sent.invite.id,
          invitedByUserId: owner.id,
          provider,
        }),
      ])

      const firstToken = extractTokenFromInviteUrl(first.inviteUrl)
      const secondToken = extractTokenFromInviteUrl(second.inviteUrl)
      expect(firstToken).not.toBe(secondToken)

      const refreshed = await readInviteLeanById(sent.invite.id)
      expect(refreshed?.status).toBe('pending')
      const rotatedHashes = new Set([hashInviteToken(firstToken), hashInviteToken(secondToken)])
      expect(rotatedHashes.has(refreshed!.tokenHash)).toBe(true)
    })
  })
})
