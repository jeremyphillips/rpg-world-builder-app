import { beforeAll, describe, expect, it } from 'vitest'

import { CSRF_HEADER } from '../lib/cookies'
import { createTestCampaign, registerAndLoginTestUser } from '../test/auth-agent'
import { registerCampaignMember } from '../test/helpers/campaign-membership'
import {
  seedCharacterParticipation,
  setMembershipControlledPcs,
} from '../test/helpers/campaign-participation'
import { minimalStandalonePcInput } from '../test/fixtures/characters'
import { minimalNpcRequestInput } from '../test/fixtures/npcs'
import { useIntegrationApp } from '../test/setup/integration-app'
import { useIntegrationDb } from '../test/setup/integration-db'
import { createCampaignNpc } from './campaign'
import { createHomebrewContent, organizationWriteConfig } from './content'
import { findCharacterVital } from './character/character.repository'
import { CampaignCharacterParticipationModel } from './campaign/participation/campaign-character-participation.model'
import { createCharacterRelationshipRecordCommand } from './character-relationships/character-relationship-mutation'
import { CharacterRelationshipModel } from './character-relationships/character-relationship.model'
import { NotificationModel } from './notification/notification.model'
import { upsertNotificationRecord } from './notification/notification.repository'

const getApp = useIntegrationApp()
useIntegrationDb()

const TEST_PASSWORD = 'supersecret'

const captainTitleId = 'omt_captain'

const minimalOrganizationInput = {
  slug: 'implicit-sm-org',
  name: 'Implicit SM Org',
  organizationDomain: 'military',
  members: {
    classAffinityIds: [],
    speciesAffinityIds: [],
    titles: [{ id: captainTitleId, label: 'Captain', priority: 50 as const }],
  },
} as const

beforeAll(async () => {
  await CharacterRelationshipModel.syncIndexes()
  await NotificationModel.syncIndexes()
})

describe('implicit state machine API proofs (R12, R14, R15)', () => {
  describe('R12 — roster and vital concurrent PATCH (LWW)', () => {
    it('applies concurrent roster and vital patches with last-write-wins; both writers succeed', async () => {
      const { agent, csrfToken } = await registerAndLoginTestUser(getApp(), {
        email: 'r12-lww-owner@example.com',
        password: TEST_PASSWORD,
        displayName: 'R12 Owner',
      })
      const campaignId = await createTestCampaign(agent, csrfToken)

      const player = await registerCampaignMember(getApp(), {
        campaignId,
        email: 'r12-lww-player@example.com',
        campaignRole: 'pc',
      })
      const createRes = await player.agent
        .post('/api/characters')
        .set(CSRF_HEADER, player.csrfToken)
        .send({ ...minimalStandalonePcInput, name: 'R12 PC' })
        .expect(201)
      const characterId = createRes.body.character.id as string

      await seedCharacterParticipation({ campaignId, characterId })
      await setMembershipControlledPcs({
        campaignId,
        userId: player.userId,
        controlledCharacterId: characterId,
      })

      const statusPath = `/api/campaigns/${campaignId}/characters/${characterId}/status`

      const [first, second] = await Promise.all([
        agent
          .patch(statusPath)
          .set(CSRF_HEADER, csrfToken)
          .send({
            vital: { status: 'alive', note: 'Writer A vital' },
            roster: { status: 'active', note: 'Writer A roster' },
          }),
        agent
          .patch(statusPath)
          .set(CSRF_HEADER, csrfToken)
          .send({
            vital: { status: 'alive', note: 'Writer B vital' },
            roster: { status: 'active', note: 'Writer B roster' },
          }),
      ])

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)

      const finalVital = await findCharacterVital(characterId)
      const participation = await CampaignCharacterParticipationModel.findOne({
        campaignId,
        characterId,
      }).lean()

      const vitalNotes = new Set([
        first.body.character.vital.note,
        second.body.character.vital.note,
      ])
      expect(vitalNotes.has(finalVital?.note ?? '')).toBe(true)

      const rosterNotes = new Set([
        first.body.participation.roster.note,
        second.body.participation.roster.note,
      ])
      expect(rosterNotes.has(participation?.roster?.note ?? '')).toBe(true)

      expect(first.body.character.vital.note).toBe(second.body.character.vital.note)
      expect(first.body.participation.roster.note).toBe(second.body.participation.roster.note)
    })
  })

  describe('R14 — relationship create idempotency after insert', () => {
    it('returns the same edge when two concurrent creates share an idempotency key', async () => {
      const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp(), {
        email: 'r14-idem@example.com',
        password: TEST_PASSWORD,
        displayName: 'R14 Owner',
      })
      const campaignId = await createTestCampaign(agent, csrfToken)

      const organization = await createHomebrewContent(
        organizationWriteConfig,
        campaignId,
        minimalOrganizationInput,
      )
      const { character: npc } = await createCampaignNpc(campaignId, userId, {
        ...minimalNpcRequestInput,
        name: 'R14 NPC',
      })

      const command = {
        idempotencyKey: 'r14-concurrent-create',
        relationship: {
          kind: 'organizationMembership' as const,
          characterId: npc.id,
          organizationId: organization.id,
          details: { lifecycle: 'current' as const, membershipTitleId: captainTitleId },
        },
      }

      const [first, second] = await Promise.allSettled([
        createCharacterRelationshipRecordCommand({
          campaignId,
          actorUserId: userId,
          command,
        }),
        createCharacterRelationshipRecordCommand({
          campaignId,
          actorUserId: userId,
          command,
        }),
      ])

      const fulfilled = [first, second].filter((result) => result.status === 'fulfilled') as Array<
        PromiseFulfilledResult<Awaited<ReturnType<typeof createCharacterRelationshipRecordCommand>>>
      >
      expect(fulfilled.length).toBeGreaterThanOrEqual(1)

      const relationshipIds = new Set(fulfilled.map((result) => result.value.id))
      expect(relationshipIds.size).toBe(1)

      const edgeCount = await CharacterRelationshipModel.countDocuments({
        campaignId,
        kind: 'organizationMembership',
        characterId: npc.id,
        organizationId: organization.id,
      })
      expect(edgeCount).toBe(1)
    })
  })

  describe('R15 — notification dedupe upsert race', () => {
    it('persists at most one notification when two concurrent upserts share a dedupe key', async () => {
      const recipient = await registerAndLoginTestUser(getApp(), {
        email: 'r15-dedupe-race@example.com',
        password: TEST_PASSWORD,
        displayName: 'R15 Recipient',
      })
      const dedupeKey = 'r15-concurrent-dedupe-key'

      const input = {
        recipientUserId: recipient.userId,
        type: 'campaign.member.assigned' as const,
        payload: { campaignId: 'campaign-r15', membershipId: 'membership-r15' },
        preview: {
          title: 'Assigned',
          description: 'Race upsert',
        },
        dedupeKey,
        resetReadState: true,
      }

      const [first, second] = await Promise.allSettled([
        upsertNotificationRecord(input),
        upsertNotificationRecord(input),
      ])

      const successes = [first, second].filter((result) => result.status === 'fulfilled')
      expect(successes.length).toBeGreaterThanOrEqual(1)

      const count = await NotificationModel.countDocuments({
        recipientUserId: recipient.userId,
        dedupeKey,
      })
      expect(count).toBe(1)
    })
  })
})
