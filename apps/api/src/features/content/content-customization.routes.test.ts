import { loadSeedSubclasses } from '@rpg/catalog/classes'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { describe, expect, it } from 'vitest'

import { CSRF_HEADER } from '../../lib/cookies'
import { createTestCampaign, registerAndLoginTestUser } from '../../test/auth-agent'
import { registerCampaignMember } from '../../test/helpers/campaign-membership'
import { useIntegrationApp } from '../../test/setup/integration-app'
import { FeatPatchModel } from './feats/feat-patch.model'
import { MonsterPatchModel } from './monsters/monster-patch.model'
import { SubclassPatchModel } from './subclasses/subclass-patch.model'

const getApp = useIntegrationApp()

const SWARM_ID = 'srd-cc-5.2.1:swarm-of-insects'
const SKELETON_ID = 'srd-cc-5.2.1:skeleton'
const LICH_ID = 'srd-cc-5.2.1:lich'

const minimalFeatInput = {
  slug: 'customization-homebrew-feat',
  name: 'Customization Homebrew Feat',
  category: 'origin' as const,
  repeatable: { allowed: false },
}

const minimalOrganizationInput = {
  slug: 'customization-org',
  name: 'Customization Org',
  organizationDomain: 'political',
  functions: ['worship'],
} as const

describe('content customization change-set routes', () => {
  it('serializes overlay identityContext for body-row availability edits', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    await MonsterPatchModel.create({
      campaignId,
      targetId: SKELETON_ID,
      generation: crypto.randomUUID(),
      patch: {
        version: 1,
        revision: 0,
        collections: {
          actions: {
            kind: 'identity',
            overrides: [{ origin: 'seed', id: 'shortsword', set: { available: false } }],
            additions: [],
            removedIds: [],
          },
        },
      },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/monsters/${SKELETON_ID}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.identityContext).toEqual(
      expect.objectContaining({
        collections: expect.objectContaining({
          actions: expect.objectContaining({
            rows: expect.objectContaining({
              shortsword: expect.objectContaining({
                campaign: expect.objectContaining({ available: false }),
              }),
            }),
          }),
        }),
      }),
    )
    expect(res.body.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          unit: 'row',
          path: 'actions',
          rowId: 'shortsword',
        }),
      ]),
    )
  })

  it('serializes overlay identityContext for legendary action availability edits', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    await MonsterPatchModel.create({
      campaignId,
      targetId: LICH_ID,
      generation: crypto.randomUUID(),
      patch: {
        version: 1,
        revision: 0,
        collections: {
          'legendaryActions.actions': {
            kind: 'identity',
            overrides: [{ origin: 'seed', id: 'deathly-teleport', set: { available: false } }],
            additions: [],
            removedIds: [],
          },
        },
      },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/monsters/${LICH_ID}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.identityContext).toEqual(
      expect.objectContaining({
        collections: expect.objectContaining({
          'legendaryActions.actions': expect.objectContaining({
            rows: expect.objectContaining({
              'deathly-teleport': expect.objectContaining({
                campaign: expect.objectContaining({ available: false }),
              }),
            }),
          }),
        }),
      }),
    )
    expect(res.body.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          unit: 'row',
          path: 'legendaryActions.actions',
          rowId: 'deathly-teleport',
        }),
      ]),
    )
  })

  it('returns 200 with changes for a manager when a system overlay patch exists', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation: crypto.randomUUID(),
      patch: {
        version: 1,
        revision: 0,
        set: { name: 'Renamed Swarm' },
      },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.entityId).toBe(SWARM_ID)
    expect(res.body.summary).toMatchObject({
      state: 'modified',
      storedPatch: 'present',
    })
    expect(res.body.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'changed',
          path: 'name',
        }),
      ]),
    )
    expect(res.body.diagnostics).toEqual({
      identityConflicts: [],
      orphanedSeedOverrides: [],
    })
    expect(res.body.failure).toBeUndefined()
  })

  it('returns unresolved shape without changes when the overlay fails to apply', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const feats = loadSeedFeats('srd-cc-5.2.1')
    const broken = feats[0]
    expect(broken).toBeDefined()
    if (!broken) throw new Error('seed feat missing')

    await FeatPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/feats/${broken.id}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body).toEqual({
      entityId: broken.id,
      summary: expect.objectContaining({
        state: 'unresolved',
        storedPatch: 'present',
        counts: null,
      }),
      failure: expect.objectContaining({
        targetId: broken.id,
        code: 'unsupported_overlay_version',
      }),
    })
    expect(res.body.changes).toBeUndefined()
    expect(res.body.diagnostics).toBeUndefined()
  })

  it('returns 403 for non-manager campaign members', async () => {
    const owner = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'customization-player@example.com',
      campaignRole: 'pc',
    })

    await member.agent
      .get(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/customization`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(403)
  })

  it('returns 400 for homebrew entities', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const created = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalFeatInput)
      .expect(201)

    const homebrewId = created.body.feats.id as string

    await agent
      .get(`/api/campaigns/${campaignId}/content/feats/${homebrewId}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(400)
  })

  it('returns 400 for non-overlay content types', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const created = await agent
      .post(`/api/campaigns/${campaignId}/content/organizations`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalOrganizationInput)
      .expect(201)

    const organizationId = created.body.organizations.id as string

    await agent
      .get(`/api/campaigns/${campaignId}/content/organizations/${organizationId}/customization`)
      .set(CSRF_HEADER, csrfToken)
      .expect(400)
  })

  it('returns 404 when the entity does not exist', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    await agent
      .get(
        `/api/campaigns/${campaignId}/content/monsters/srd-cc-5.2.1:missing-monster/customization`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(404)
  })

  it('returns subclass change sets on the nested subclass route', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) throw new Error('seed subclass missing')

    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      generation: crypto.randomUUID(),
      patch: {
        version: 1,
        revision: 0,
        set: { tagline: 'Patched champion tagline' },
      },
    })

    const resolved = await agent
      .get(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses/${champion.id}/customization`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(resolved.body.entityId).toBe(champion.id)
    expect(resolved.body.summary.state).toBe('modified')
    expect(resolved.body.changes.length).toBeGreaterThan(0)

    await SubclassPatchModel.findOneAndDelete({ campaignId, targetId: champion.id })
    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      patch: { name: 'Unversioned subclass overlay' },
    })

    const unresolved = await agent
      .get(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses/${champion.id}/customization`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(unresolved.body.summary.state).toBe('unresolved')
    expect(unresolved.body.failure).toMatchObject({
      targetId: champion.id,
      code: 'unsupported_overlay_version',
    })
    expect(unresolved.body.changes).toBeUndefined()
  })
})
