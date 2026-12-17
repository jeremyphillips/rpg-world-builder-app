import { randomUUID } from 'node:crypto'

import { loadSeedSpecies } from '@rpg/catalog/species'
import {
  encodeOverlayVersionFromPatchDocument,
  EXPECTED_OVERLAY_VERSION_FIELD,
} from '@rpg/contracts'
import { beforeEach, describe, expect, it } from 'vitest'

import { CSRF_HEADER } from '../../lib/cookies'
import { setMongoTransactionsEnabled } from '../../lib/mongo-transaction'
import { createTestCampaign, registerAndLoginTestUser } from '../../test/auth-agent'
import { minimalNpcRequestInput } from '../../test/fixtures/npcs'
import { registerCampaignMember } from '../../test/helpers/campaign-membership'
import {
  overlayPatchGeneration,
  seedStoredOverlayOnPatchModel,
} from '../../test/helpers/system-overlay-write'
import { useIntegrationApp } from '../../test/setup/integration-app'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { createCampaignNpc } from '../campaign'
import { createMediaAssetRecord, MediaReferenceModel } from '../media'
import { ClassPatchModel } from './classes/class-patch.model'
import { MonsterPatchModel } from './monsters/monster-patch.model'
import { SpeciesPatchModel } from './species/species-patch.model'
import { contentEntityBody } from './lib/resolve-system-overlay.lib'
import { setContentOverlayResetTransactionTestHook } from './lib/content-overlay-reset-test-hook'

const getApp = useIntegrationApp()

useIntegrationDb()

const SWARM_ID = 'srd-cc-5.2.1:swarm-of-insects'
const FIGHTER_ID = 'srd-cc-5.2.1:fighter'
const ELF_ID = 'srd-cc-5.2.1:elf'
const ADDED_HERITAGE_ID = 'campaign-overlay-heritage-added'

async function overlayTokenForPatch(
  patchModel: typeof SpeciesPatchModel,
  campaignId: string,
  targetId: string,
): Promise<string> {
  const doc = await patchModel
    .findOne({ campaignId, targetId })
    .lean<{ generation?: string; patch?: unknown }>()
  expect(doc?.generation).toBeTruthy()
  return encodeOverlayVersionFromPatchDocument({
    generation: doc!.generation!,
    patch: doc!.patch,
  })
}

describe('content overlay reset routes', () => {
  beforeEach(() => {
    setMongoTransactionsEnabled(true)
    setContentOverlayResetTransactionTestHook(null)
  })

  it('resets a patched system row and returns projected list shape', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()

    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch: {
        version: 1,
        revision: 0,
        set: { name: 'Renamed Swarm' },
      },
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: { version: 1, revision: 0, set: { name: 'Renamed Swarm' } },
    })

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.monsters.id).toBe(SWARM_ID)
    expect(res.body.monsters.customization).toMatchObject({
      state: 'unmodified',
      storedPatch: 'none',
    })
    expect(await MonsterPatchModel.exists({ campaignId, targetId: SWARM_ID })).toBeNull()
  })

  it('is idempotent when no patch exists and expected version is null', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: null })
      .expect(200)

    expect(res.body.monsters.id).toBe(SWARM_ID)
    expect(res.body.monsters.customization?.state).toBe('unmodified')
  })

  it('returns stale_revision when the patch is already gone but token is non-null', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const patch = { version: 1, revision: 0, set: { name: 'Ghost' } }
    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })

    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch,
    })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
  })

  it('blocks reset when a participating character references a DM-added row', async () => {
    const campaign = await makeSpeciesOverlayCampaign()
    const { agent, csrfToken, campaignId } = campaign

    await createCampaignNpc(campaignId, campaign.ownerUserId, {
      ...minimalNpcRequestInput,
      name: 'Heritage bearer',
      species: { id: ELF_ID, heritageId: ADDED_HERITAGE_ID },
    })

    const availability = await agent
      .get(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay/reset-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(availability.body).toEqual({
      status: 'blocked',
      blockers: [expect.objectContaining({ kind: 'usage' })],
    })

    const token = await overlayTokenForPatch(SpeciesPatchModel, campaignId, ELF_ID)
    const blocked = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)

    expect(blocked.body.error.code).toBe('reset_blocked')
    expect(blocked.body.error.details.blockers).toHaveLength(1)
    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeTruthy()
  })

  it('returns 403 for non-manager campaign members', async () => {
    const owner = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'overlay-reset-player@example.com',
      campaignRole: 'pc',
    })

    await member.agent
      .get(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay/reset-availability`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(403)
  })

  it('rejects homebrew targets with 400', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const created = await agent
      .post(`/api/campaigns/${campaignId}/content/organizations`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        slug: 'overlay-reset-org',
        name: 'Overlay Org',
        organizationDomain: 'political',
        functions: ['worship'],
      })
      .expect(201)

    const orgId = created.body.organizations.id as string
    await agent
      .get(`/api/campaigns/${campaignId}/content/organizations/${orgId}/overlay/reset-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(400)
  })

  it('returns overlay-generation-missing when generation is absent on the patch document', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    await MonsterPatchModel.collection.insertOne({
      campaignId,
      targetId: SWARM_ID,
      patch: { version: 1, revision: 0, set: { name: 'Unversioned' } },
    })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: null })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('overlay_generation_missing')
      })
  })

  it('returns transactions_unavailable when media is ledger-attached and transactions are disabled', async () => {
    setMongoTransactionsEnabled(false)
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const patch = { version: 1, revision: 0, set: { name: 'Media fighter' } }

    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation,
      patch,
    })

    const assetId = randomUUID()
    const scopeKey = `campaign-content:${campaignId}`
    await createMediaAssetRecord({
      _id: assetId,
      sessionId: randomUUID(),
      scopeKind: 'campaign-content',
      scopeKey,
      campaignId,
      createdByUserId: 'user-1',
      storageKey: `media/${assetId}/original.png`,
      originalFilename: 'sample.png',
      mimeType: 'image/png',
      byteSize: 128,
      orientedWidth: 1200,
      orientedHeight: 900,
      contentHash: randomUUID(),
      animated: false,
      lifecycle: 'ready',
      referenceCount: 1,
      leaseExpiresAt: new Date(Date.now() + 60_000),
    })

    await MediaReferenceModel.create({
      _id: randomUUID(),
      assetId,
      subjectKind: 'content',
      subjectId: FIGHTER_ID,
      scopeKey,
      attachmentId: 'img-ledger-1',
    })

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(503)
      .expect((res) => {
        expect(res.body.error.code).toBe('transactions_unavailable')
      })
  })

  it('returns postResetReferences when a character references a candidate row after the in-transaction blocker check', async () => {
    const campaign = await makeSpeciesOverlayCampaign()
    const { agent, csrfToken, campaignId, ownerUserId } = campaign
    const token = await overlayTokenForPatch(SpeciesPatchModel, campaignId, ELF_ID)

    setContentOverlayResetTransactionTestHook({
      afterBlockerCheck: async () => {
        await createCampaignNpc(campaignId, ownerUserId, {
          ...minimalNpcRequestInput,
          name: 'Late heritage bearer',
          species: { id: ELF_ID, heritageId: ADDED_HERITAGE_ID },
        })
      },
    })

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.postResetReferences).toHaveLength(1)
    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeNull()
  })
})

async function makeSpeciesOverlayCampaign(): Promise<{
  agent: Awaited<ReturnType<typeof registerAndLoginTestUser>>['agent']
  csrfToken: string
  campaignId: string
  ownerUserId: string
}> {
  const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
  const campaignId = await createTestCampaign(agent, csrfToken)
  const elfSeed = loadSeedSpecies('srd-cc-5.2.1').find((row) => row.id === ELF_ID)
  expect(elfSeed).toBeDefined()
  if (!elfSeed) throw new Error('elf seed missing')
  const seedBody = contentEntityBody(elfSeed as unknown as Record<string, unknown>)
  const draftBody = {
    ...seedBody,
    heritage: {
      ...(seedBody.heritage as Record<string, unknown>),
      options: [
        ...(((seedBody.heritage as { options?: unknown[] })?.options ?? []) as unknown[]),
        { kind: 'custom', id: ADDED_HERITAGE_ID, name: 'Campaign heritage' },
      ],
    },
  }

  await seedStoredOverlayOnPatchModel({
    patchModel: SpeciesPatchModel,
    campaignId,
    targetId: ELF_ID,
    participantId: 'species',
    catalogSeed: seedBody,
    baseline: seedBody,
    draft: draftBody,
  })

  return { agent, csrfToken, campaignId, ownerUserId: userId }
}
