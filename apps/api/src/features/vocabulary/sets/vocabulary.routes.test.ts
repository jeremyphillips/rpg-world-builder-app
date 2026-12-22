import request, { type Agent } from 'supertest'
import { describe, expect, it } from 'vitest'

import {
  ACTION_BATCH_VALIDATE_FAILURE_MESSAGES,
  ACTION_VALIDATE_BATCH_TARGET_LIMIT,
  CREATURE_TYPE_SET_ID,
} from '@rpg/contracts'

import { CSRF_HEADER } from '../../../lib/cookies'
import { createTestCampaign, registerAndLoginTestUser } from '../../../test/auth-agent'
import { registerCampaignMember } from '../../../test/helpers/campaign-membership'
import { useIntegrationApp } from '../../../test/setup/integration-app'

const getApp = useIntegrationApp()

async function registerAndLogin(): Promise<{ agent: Agent; csrfToken: string }> {
  return registerAndLoginTestUser(getApp())
}

async function createCampaign(agent: Agent, csrfToken: string): Promise<string> {
  return createTestCampaign(agent, csrfToken, 'Vocabulary Test')
}

describe('vocabulary routes', () => {
  it('lists and reads resolved vocabulary sets for campaign members', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/vocabulary`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(listRes.body.sets.length).toBeGreaterThan(0)

    const setRes = await agent
      .get(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(setRes.body.set.id).toBe(CREATURE_TYPE_SET_ID)
    expect(setRes.body.set.options.some((option: { id: string }) => option.id === 'humanoid')).toBe(
      true,
    )
  })

  it('creates, patches, and deletes campaign vocabulary entries for managers', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ id: 'robot', label: 'Robot' })
      .expect(201)

    expect(createRes.body.set.options.some((option: { id: string }) => option.id === 'robot')).toBe(
      true,
    )

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/robot`)
      .set(CSRF_HEADER, csrfToken)
      .send({ label: 'Automaton' })
      .expect(200)

    expect(
      patchRes.body.set.options.find((option: { id: string }) => option.id === 'robot')?.label,
    ).toBe('Automaton')

    const deleteRes = await agent
      .delete(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/robot`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(deleteRes.body.set.options.some((option: { id: string }) => option.id === 'robot')).toBe(
      false,
    )
  })

  it('rejects duplicate ids and forbids deleting system entries', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ label: 'Humanoid' })
      .expect(409)

    await agent
      .delete(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/humanoid`)
      .set(CSRF_HEADER, csrfToken)
      .expect(403)
  })

  it('requires authentication for vocabulary reads', async () => {
    await request(getApp()).get('/api/campaigns/000000000000000000000000/vocabulary').expect(401)
  })

  it('returns vocabulary entry usage with derived usedBy count', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const usageRes = await agent
      .get(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/humanoid/usage`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(usageRes.body.usage.usedBy).toBe(usageRes.body.usage.references.length)
    expect(Array.isArray(usageRes.body.usage.references)).toBe(true)
  })

  it('returns batch usage summary labels and bounded usedBySummary on set reads', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const setRes = await agent
      .get(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(setRes.body.set.usageSummaryLabels).toEqual({
      singular: 'species',
      plural: 'species',
    })

    const humanoid = setRes.body.set.options.find(
      (option: { id: string }) => option.id === 'humanoid',
    )
    expect(humanoid.usedBy).toBeGreaterThanOrEqual(0)
    if (humanoid.usedBy > 0) {
      expect(humanoid.usedBySummary.length).toBeLessThanOrEqual(4)
      expect(humanoid.usedBySummary.length).toBeLessThanOrEqual(humanoid.usedBy)
    }
  })

  it('returns nested validation paths for unknown monsterRecommendations skillRefs', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const res = await agent
      .patch(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/dragon`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        monsterRecommendations: {
          skillRefs: ['not-a-real-skill'],
        },
      })
      .expect(400)

    expect(res.body.error.details.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'monsterRecommendations.skillRefs.0',
          code: 'unknown_skill',
        }),
      ]),
    )
  })

  it('returns nested validation paths for invalid monsterRecommendations payloads', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const res = await agent
      .patch(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/dragon`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        monsterRecommendations: {
          skillRefs: ['srd-cc-5.2.1:perception'],
        },
      })
      .expect(400)

    expect(res.body.error.details.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'monsterRecommendations.skillRefs.0',
        }),
      ]),
    )
  })

  it('rejects create payloads with setId in the body', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ setId: CREATURE_TYPE_SET_ID, label: 'Robot' })
      .expect(400)
  })

  it('returns delete availability preflight for campaign entries', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ label: 'Robot' })
      .expect(201)

    const availabilityRes = await agent
      .get(
        `/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/robot/delete-availability`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(availabilityRes.body.availability.status).toBe('allowed')
  })

  it('forbids vocabulary mutations when set capabilities are disabled', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/damage-types/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ label: 'Psychic' })
      .expect(403)

    await agent
      .patch(`/api/campaigns/${campaignId}/vocabulary/damage-types/entries/psychic`)
      .set(CSRF_HEADER, csrfToken)
      .send({ label: 'Psionic' })
      .expect(403)

    await agent
      .delete(`/api/campaigns/${campaignId}/vocabulary/damage-types/entries/psychic`)
      .set(CSRF_HEADER, csrfToken)
      .expect(403)
  })

  it('returns not found for disable preflight when disableGuard is disabled', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .get(
        `/api/campaigns/${campaignId}/vocabulary/damage-types/entries/psychic/disable-availability`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(404)
  })

  it('returns batch disable-availability with allowed targets when disableGuard is disabled', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    const res = await agent
      .post(
        `/api/campaigns/${campaignId}/vocabulary/damage-types/entries/disable-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entryId: 'psychic' }, { entryId: 'fire' }] })
      .expect(200)

    expect(res.body.targets).toHaveLength(2)
    expect(res.body.targets.map((target: { targetId: string }) => target.targetId)).toEqual([
      'psychic',
      'fire',
    ])
    expect(
      res.body.targets.every(
        (target: { availability: { status: string } }) => target.availability?.status === 'allowed',
      ),
    ).toBe(true)
  })

  it('rejects duplicate entry IDs in vocabulary disable batch requests', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(
        `/api/campaigns/${campaignId}/vocabulary/damage-types/entries/disable-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entryId: 'psychic' }, { entryId: 'psychic' }] })
      .expect(400)
  })

  it('rejects vocabulary disable batch requests above the target limit', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(
        `/api/campaigns/${campaignId}/vocabulary/damage-types/entries/disable-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({
        targets: Array.from({ length: ACTION_VALIDATE_BATCH_TARGET_LIMIT + 1 }, (_, index) => ({
          entryId: `entry_${index}`,
        })),
      })
      .expect(400)
  })

  it('requires owner/co-owner auth for vocabulary disable batch requests', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'vocab-batch-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createCampaign(owner.agent, owner.csrfToken)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'vocab-batch-member@example.com',
      campaignRole: 'pc',
    })

    await member.agent
      .post(
        `/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/disable-availability/batch`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .send({ targets: [{ entryId: 'humanoid' }] })
      .expect(403)
  })

  it('returns mixed allowed and blocked creature-type disable batch availability', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries`)
      .set(CSRF_HEADER, csrfToken)
      .send({ id: 'robot', label: 'Robot' })
      .expect(201)

    const res = await agent
      .post(
        `/api/campaigns/${campaignId}/vocabulary/${CREATURE_TYPE_SET_ID}/entries/disable-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entryId: 'robot' }, { entryId: 'humanoid' }, { entryId: 'missing' }] })
      .expect(200)

    expect(res.body.targets.map((target: { targetId: string }) => target.targetId)).toEqual([
      'robot',
      'humanoid',
      'missing',
    ])
    expect(res.body.targets[0]).toMatchObject({
      availability: { status: 'allowed' },
    })
    expect(res.body.targets[1]).toMatchObject({
      availability: { status: 'blocked' },
    })
    expect(res.body.targets[2]).toMatchObject({
      failure: {
        code: 'not_found',
        message: ACTION_BATCH_VALIDATE_FAILURE_MESSAGES.notFound,
      },
    })
  })
})
