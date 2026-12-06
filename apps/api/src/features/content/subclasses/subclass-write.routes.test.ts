import { loadSeedSubclasses } from '@rpg/catalog/classes'
import { type Agent } from 'supertest'
import { describe, expect, it } from 'vitest'

import { createGrantRowId, SUBCLASS_TARGET_OVERLAY_UNRESOLVED_ISSUE_CODE } from '@rpg/contracts'

import { CSRF_HEADER } from '../../../lib/cookies'
import { overlayUpdateFromBodies } from '../../../test/helpers/system-overlay-write'
import { createTestCampaign, registerAndLoginTestUser } from '../../../test/auth-agent'
import { minimalNpcRequestInput } from '../../../test/fixtures/npcs'
import { useIntegrationApp } from '../../../test/setup/integration-app'
import { SubclassPatchModel } from './subclass-patch.model'

const getApp = useIntegrationApp()
const FIGHTER_CLASS_ID = 'srd-cc-5.2.1:fighter'
const WIZARD_CLASS_ID = 'srd-cc-5.2.1:wizard'

async function registerAndLogin(): Promise<{ agent: Agent; csrfToken: string }> {
  return registerAndLoginTestUser(getApp())
}

const minimalSubclassInput = {
  slug: 'route-write-subclass',
  name: 'Route Write Subclass',
  classId: FIGHTER_CLASS_ID,
  tagline: 'A test subclass',
  features: [{ kind: 'custom', id: 'feature-1', name: 'Test Feature', level: 3 }],
}

describe('subclass write routes', () => {
  it('retains a subclass language choice at its authored unlock after an unrelated patch', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const route = `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`
    const grantGroups = [
      {
        unlock: { level: 3 },
        grants: [
          { id: createGrantRowId(), kind: 'languageChoice', choose: 1, categories: ['standard'] },
        ],
      },
    ]
    const created = await agent
      .post(route)
      .set(CSRF_HEADER, csrfToken)
      .send({
        ...minimalSubclassInput,
        features: [{ ...minimalSubclassInput.features[0], grantGroups }],
      })
      .expect(201)
    const subclass = created.body.subclasses
    expect(subclass.features[0]).toMatchObject({ grantGroups })
    await agent
      .patch(`${route}/${subclass.id}`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        tagline: 'Edited tagline',
      })
      .expect(200)
    const listing = await agent.get(route).expect(200)
    const reloaded = listing.body.subclasses.find(
      (record: { id: string }) => record.id === subclass.id,
    )
    expect(reloaded?.features).toEqual(subclass.features)
  })

  it('creates homebrew subclass, patches system subclass, toggles availability, and clears via reload', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSubclassInput)
      .expect(201)

    const entityId = createRes.body.subclasses.id as string
    expect(createRes.body.subclasses.catalogLayer).toBe('homebrew')
    expect(createRes.body.subclasses.classId).toBe(FIGHTER_CLASS_ID)

    const listAfterCreate = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(
      listAfterCreate.body.subclasses.find((row: { id: string }) => row.id === entityId)?.name,
    ).toBe('Route Write Subclass')
    expect(
      listAfterCreate.body.subclasses.find((row: { id: string }) => row.id === entityId)
        ?.campaignAccess?.available,
    ).toBe(true)

    const patchRes = await agent
      .patch(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${entityId}`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ name: 'Updated Route Write Subclass' })
      .expect(200)

    expect(patchRes.body.subclasses.name).toBe('Updated Route Write Subclass')

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const champion = listRes.body.subclasses.find(
      (row: { slug: string }) => row.slug === 'champion',
    )
    expect(champion).toBeDefined()

    const systemPatchRes = await agent
      .patch(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${champion.id}`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send(
        overlayUpdateFromBodies({
          participantId: 'subclasses',
          catalogSeed: champion,
          baseline: champion,
          draft: { ...champion, tagline: 'Patched Champion Tagline' },
          expectedOverlayRevision:
            typeof champion.overlayRevision === 'number' ? champion.overlayRevision : 0,
        }),
      )
      .expect(200)

    expect(systemPatchRes.body.subclasses.tagline).toBe('Patched Champion Tagline')

    const availabilityRes = await agent
      .patch(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${champion.id}/campaign-access`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(200)

    expect(availabilityRes.body.result.campaignAccess.available).toBe(false)
    expect(availabilityRes.body.result.campaignAccess.effectiveAudience).toBe('none')

    const reloadRes = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const reloadedChampion = reloadRes.body.subclasses.find(
      (row: { id: string }) => row.id === champion.id,
    )
    expect(reloadedChampion.campaignAccess.available).toBe(false)
    expect(reloadedChampion.campaignAccess.effectiveAudience).toBe('none')
    expect(reloadedChampion.tagline).toBe('Patched Champion Tagline')
  })

  it('returns blocked delete when a character references the homebrew subclass', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSubclassInput)
      .expect(201)

    const entityId = createRes.body.subclasses.id as string

    await agent
      .post(`/api/campaigns/${campaignId}/npcs`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        ...minimalNpcRequestInput,
        name: 'Blocking NPC',
        classes: [{ classId: FIGHTER_CLASS_ID, level: 3, subclassId: entityId }],
      })
      .expect(201)

    const res = await agent
      .delete(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${entityId}`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(409)

    expect(res.body.result.status).toBe('blocked')
    expect(Array.isArray(res.body.result.blockers)).toBe(true)
  })

  it('returns deletion availability for a homebrew subclass', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSubclassInput)
      .expect(201)

    const entityId = createRes.body.subclasses.id as string

    const res = await agent
      .get(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${entityId}/deletion-availability`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.availability).toEqual({ status: 'allowed' })
  })

  it('rejects PATCH when body classId does not match the route', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSubclassInput)
      .expect(201)

    const entityId = createRes.body.subclasses.id as string

    await agent
      .patch(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/${entityId}`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ classId: 'srd-cc-5.2.1:wizard', name: 'Mismatch' })
      .expect(400)
  })

  it('returns structured 409 when batch targets an unresolved subclass overlay', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) return

    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      patch: { name: 'Unversioned overlay' },
    })

    const res = await agent
      .post(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/campaign-access-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entityId: champion.id }] })
      .expect(409)

    expect(res.body.error?.code).toBe('unsupported_overlay_version')
    expect(res.body.error?.details?.issues).toEqual([
      expect.objectContaining({
        path: 'targets.0.entityId',
        code: SUBCLASS_TARGET_OVERLAY_UNRESOLVED_ISSUE_CODE,
      }),
    ])
  })

  it('rejects subclass batch requests when targets belong to a different parent class', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const wizardListRes = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${WIZARD_CLASS_ID}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const wizardSubclass = wizardListRes.body.subclasses[0]
    expect(wizardSubclass).toBeDefined()

    await agent
      .post(
        `/api/campaigns/${campaignId}/content/classes/${FIGHTER_CLASS_ID}/subclasses/campaign-access-availability/batch`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entityId: wizardSubclass.id as string }] })
      .expect(400)
      .expect((res) => {
        expect(res.body.error?.code).toBe('mixed_subclass_parents')
      })
  })
})
