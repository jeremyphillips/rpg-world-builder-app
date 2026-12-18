import { randomUUID } from 'node:crypto'

import { loadSeedSpecies } from '@rpg/catalog/species'
import { loadSeedSubclasses } from '@rpg/catalog/classes'
import {
  catalogContentMediaExpectedRevisionField,
  createGrantRowId,
  encodeOverlayVersionFromPatchDocument,
  EXPECTED_OVERLAY_VERSION_FIELD,
} from '@rpg/contracts'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CSRF_HEADER } from '../../lib/cookies'
import { setMongoTransactionsEnabled } from '../../lib/mongo-transaction'
import { createTestCampaign, registerAndLoginTestUser } from '../../test/auth-agent'
import { minimalNpcRequestInput } from '../../test/fixtures/npcs'
import { registerCampaignMember } from '../../test/helpers/campaign-membership'
import {
  overlayNameOnlyUpdate,
  overlayPatchGeneration,
  overlayUpdateFromBodies,
  seedStoredOverlayOnPatchModel,
} from '../../test/helpers/system-overlay-write'
import { useIntegrationApp } from '../../test/setup/integration-app'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { createCampaignNpc } from '../campaign'
import { CharacterModel } from '../character'
import { CampaignCharacterParticipationModel } from '../campaign/participation/campaign-character-participation.model'
import {
  createMediaAssetRecord,
  findMediaAssetsByIds,
  findMediaReferencesForSubject,
  MediaReferenceModel,
} from '../media'
import { classWriteConfig } from './classes/classes.config'
import { ClassPatchModel } from './classes/class-patch.model'
import { MonsterPatchModel } from './monsters/monster-patch.model'
import { EquipmentPatchModel } from './equipment/equipment-patch.model'
import { SpeciesPatchModel } from './species/species-patch.model'
import { SubclassPatchModel } from './subclasses/subclass-patch.model'
import { resolveCatalogForCampaign } from './content.service'
import { updateContentEntity } from './lib/content-write.service'
import { contentEntityBody } from './lib/resolve-system-overlay.lib'
import {
  setContentOverlayResetPostCommitScanHook,
  setContentOverlayResetTransactionTestHook,
} from './lib/content-overlay-reset-test-hook'
import { setContentOverlayResetWriteProjectionHook } from './lib/content-overlay-reset-response.lib'

const getApp = useIntegrationApp()

useIntegrationDb()

const SWARM_ID = 'srd-cc-5.2.1:swarm-of-insects'
const FIGHTER_ID = 'srd-cc-5.2.1:fighter'
const WIZARD_ID = 'srd-cc-5.2.1:wizard'
const ELF_ID = 'srd-cc-5.2.1:elf'
const ADDED_HERITAGE_ID = 'campaign-overlay-heritage-added'
const LONGSWORD_ID = 'srd-cc-5.2.1:longsword'
const ADDED_EQUIPMENT_ENTRY_ID = 'campaign-overlay-equipment-entry'
const ADDED_FEATURE_ID = 'campaign-overlay-class-feature'
const ADDED_NESTED_TABLE_ROW_ID = 'campaign-overlay-nested-table-row'

function createResetTransactionGate() {
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  return { wait, release: () => release() }
}

function mediaSubject(entityId: string, campaignId: string) {
  return {
    kind: 'content' as const,
    id: entityId,
    scopeKey: `campaign-content:${campaignId}`,
  }
}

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
    setContentOverlayResetPostCommitScanHook(null)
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
    expect(res.body.postResetReferences ?? []).toEqual([])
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

    const generation = overlayPatchGeneration()
    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch: { version: 1, revision: 0, set: { name: 'Player blocked' } },
    })
    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: { version: 1, revision: 0, set: { name: 'Player blocked' } },
    })

    await member.agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, member.csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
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

  it('blocks reset for feature grantId and grantRowId references', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const grantRowId = createGrantRowId()
    const generation = overlayPatchGeneration()
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        features: {
          kind: 'identity',
          overrides: [],
          additions: [
            {
              origin: 'homebrew',
              id: ADDED_FEATURE_ID,
              row: { kind: 'custom', name: 'Campaign feature', level: 1 },
            },
          ],
          removedIds: [],
        },
      },
    }

    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation,
      patch,
    })

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })

    const npc = await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'GrantId blocker',
    })
    await CharacterModel.updateOne(
      { _id: npc.character.id },
      {
        $set: {
          classes: [{ classId: FIGHTER_ID, level: 1 }],
          sources: [{ grantId: ADDED_FEATURE_ID, grantRowId }],
        },
      },
    )

    const availability = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay/reset-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    expect(availability.body.status).toBe('blocked')

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })
  })

  it('blocks reset when a character references a candidate grantRowId', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        features: {
          kind: 'identity',
          overrides: [],
          additions: [
            {
              origin: 'homebrew',
              id: ADDED_FEATURE_ID,
              row: { kind: 'custom', name: 'Campaign feature', level: 1 },
            },
          ],
          removedIds: [],
        },
      },
    }

    await ClassPatchModel.create({ campaignId, targetId: FIGHTER_ID, generation, patch })

    const npc = await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'GrantRowId blocker',
    })
    await CharacterModel.updateOne(
      { _id: npc.character.id },
      {
        $set: {
          classes: [{ classId: FIGHTER_ID, level: 1 }],
          sources: [{ grantId: 'seed-grant', grantRowId: ADDED_FEATURE_ID }],
        },
      },
    )

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })
    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })
  })

  it('blocks reset for nested additions inside an added parent row', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        features: {
          kind: 'identity',
          overrides: [],
          additions: [
            {
              origin: 'homebrew',
              id: ADDED_FEATURE_ID,
              row: { kind: 'custom', name: 'Parent feature', level: 1 },
              collections: {
                tables: {
                  kind: 'identity',
                  overrides: [],
                  additions: [
                    {
                      origin: 'homebrew',
                      id: ADDED_NESTED_TABLE_ROW_ID,
                      row: { name: 'Nested cell row' },
                    },
                  ],
                  removedIds: [],
                },
              },
            },
          ],
          removedIds: [],
        },
      },
    }

    await ClassPatchModel.create({ campaignId, targetId: FIGHTER_ID, generation, patch })

    const npc = await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'Nested row bearer',
    })
    await CharacterModel.updateOne(
      { _id: npc.character.id },
      {
        $set: {
          classes: [{ classId: FIGHTER_ID, level: 1 }],
          sources: [{ grantId: ADDED_NESTED_TABLE_ROW_ID, grantRowId: createGrantRowId() }],
        },
      },
    )

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })
    await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay/reset-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('blocked')
      })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })
  })

  it('requires both equipment entity reference and owned candidate id for equipment blockers', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()

    await EquipmentPatchModel.create({
      campaignId,
      targetId: LONGSWORD_ID,
      generation,
      patch: {
        collections: {
          variants: {
            additions: [{ entryId: ADDED_EQUIPMENT_ENTRY_ID }],
          },
        },
      },
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: {
        collections: {
          variants: {
            additions: [{ entryId: ADDED_EQUIPMENT_ENTRY_ID }],
          },
        },
      },
    })

    const grantRowId = createGrantRowId()
    const grantOnlyNpc = await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'Grant-only bearer',
    })
    await CharacterModel.updateOne(
      { _id: grantOnlyNpc.character.id },
      {
        $set: {
          sources: [{ grantId: ADDED_EQUIPMENT_ENTRY_ID, grantRowId }],
        },
      },
    )

    const allowed = await agent
      .get(
        `/api/campaigns/${campaignId}/content/equipment/${LONGSWORD_ID}/overlay/reset-availability`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    expect(allowed.body.status).toBe('allowed')

    await CharacterModel.updateOne(
      { _id: grantOnlyNpc.character.id },
      {
        $set: {
          sources: [{ grantId: ADDED_EQUIPMENT_ENTRY_ID, grantRowId }],
          equipment: {
            weapons: [
              {
                equipmentId: LONGSWORD_ID,
                kind: 'weapon',
                quantity: 1,
                sources: [{ kind: 'manual' }],
              },
            ],
          },
        },
      },
    )

    const blocked = await agent
      .get(
        `/api/campaigns/${campaignId}/content/equipment/${LONGSWORD_ID}/overlay/reset-availability`,
      )
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    expect(blocked.body.status).toBe('blocked')

    await agent
      .delete(`/api/campaigns/${campaignId}/content/equipment/${LONGSWORD_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })
  })

  it('returns postResetReferenceScanFailed when the post-commit re-scan throws', async () => {
    const campaign = await makeSpeciesOverlayCampaign()
    const { agent, csrfToken, campaignId } = campaign
    const token = await overlayTokenForPatch(SpeciesPatchModel, campaignId, ELF_ID)
    setContentOverlayResetPostCommitScanHook(async () => {
      throw new Error('post-commit scan failed')
    })

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.species.id).toBe(ELF_ID)
    expect(res.body.postResetReferenceScanFailed).toBe(true)
    expect(res.body.postResetReferences).toBeUndefined()
    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeNull()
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

  it('blocks reset when a closed participation character references a DM-added row', async () => {
    const campaign = await makeSpeciesOverlayCampaign()
    const { agent, csrfToken, campaignId, ownerUserId } = campaign

    const npc = await createCampaignNpc(campaignId, ownerUserId, {
      ...minimalNpcRequestInput,
      name: 'Closed heritage bearer',
      species: { id: ELF_ID, heritageId: ADDED_HERITAGE_ID },
    })

    await CampaignCharacterParticipationModel.updateOne(
      { campaignId, characterId: npc.character.id },
      { $set: { leftAt: new Date() } },
    )

    const token = await overlayTokenForPatch(SpeciesPatchModel, campaignId, ELF_ID)
    await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })

    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeTruthy()
  })

  it('blocks reset for malformed overlays via tolerant addition-id scan', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()

    await SpeciesPatchModel.create({
      campaignId,
      targetId: ELF_ID,
      generation,
      patch: {
        collections: {
          heritage: {
            options: {
              additions: [{ id: ADDED_HERITAGE_ID }],
            },
          },
        },
      },
    })

    await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'Malformed overlay heritage bearer',
      species: { id: ELF_ID, heritageId: ADDED_HERITAGE_ID },
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: {
        collections: {
          heritage: {
            options: {
              additions: [{ id: ADDED_HERITAGE_ID }],
            },
          },
        },
      },
    })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('reset_blocked')
      })
  })

  it('deletes non-object stored patches with an unreadable-revision token', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()

    await MonsterPatchModel.collection.insertOne({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch: 'legacy-string-patch',
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: 'legacy-string-patch',
    })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(await MonsterPatchModel.exists({ campaignId, targetId: SWARM_ID })).toBeNull()
  })

  it('deletes malformed overlay documents with an unreadable-revision token', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const malformedPatch = {
      collections: { traits: { additions: [{ id: 'orphan-trait' }] } },
    }

    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch: malformedPatch,
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: malformedPatch,
    })
    expect(token).toBeTruthy()

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(await MonsterPatchModel.exists({ campaignId, targetId: SWARM_ID })).toBeNull()
  })

  it('returns stale_revision when unreadable token no longer matches after revision becomes readable', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const malformedPatch = { set: { name: 'Malformed swarm' } }

    await MonsterPatchModel.create({
      campaignId,
      targetId: SWARM_ID,
      generation,
      patch: malformedPatch,
    })

    const unreadableToken = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: malformedPatch,
    })

    setContentOverlayResetTransactionTestHook({
      afterBlockerCheck: async () => {
        await MonsterPatchModel.updateOne(
          { campaignId, targetId: SWARM_ID },
          { $set: { 'patch.revision': 0, 'patch.version': 1 } },
        )
      },
    })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/monsters/${SWARM_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: unreadableToken })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('stale_revision')
      })

    expect(await MonsterPatchModel.exists({ campaignId, targetId: SWARM_ID })).toBeTruthy()
  })

  it('resets a patched subclass on the nested subclass overlay route', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) throw new Error('seed subclass missing')

    const classGeneration = overlayPatchGeneration()
    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation: classGeneration,
      patch: { version: 1, revision: 0, set: { name: 'Sibling class patch' } },
    })

    const subclassGeneration = overlayPatchGeneration()
    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      generation: subclassGeneration,
      patch: { version: 1, revision: 0, set: { tagline: 'Patched champion' } },
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation: subclassGeneration,
      patch: { version: 1, revision: 0, set: { tagline: 'Patched champion' } },
    })

    const res = await agent
      .delete(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses/${champion.id}/overlay`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.subclasses.id).toBe(champion.id)
    expect(res.body.subclasses.customization?.state).toBe('unmodified')
    expect(await SubclassPatchModel.exists({ campaignId, targetId: champion.id })).toBeNull()
    expect(await ClassPatchModel.exists({ campaignId, targetId: FIGHTER_ID })).toBeTruthy()
  })

  it('releases ledger media on reset while preserving shared asset references on other subjects', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const sharedAssetId = randomUUID()
    const scopeKey = `campaign-content:${campaignId}`

    await createMediaAssetRecord({
      _id: sharedAssetId,
      sessionId: randomUUID(),
      scopeKind: 'campaign-content',
      scopeKey,
      campaignId,
      createdByUserId: 'user-1',
      storageKey: `media/${sharedAssetId}/original.png`,
      originalFilename: 'shared.png',
      mimeType: 'image/png',
      byteSize: 128,
      orientedWidth: 1200,
      orientedHeight: 900,
      contentHash: randomUUID(),
      animated: false,
      lifecycle: 'ready',
      referenceCount: 2,
      leaseExpiresAt: new Date(Date.now() + 60_000),
    })

    const generation = overlayPatchGeneration()
    const patch = { version: 1, revision: 0, set: { name: 'Fighter with broken patch media' } }
    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation,
      patch,
    })

    await MediaReferenceModel.create({
      _id: randomUUID(),
      assetId: sharedAssetId,
      subjectKind: 'content',
      subjectId: FIGHTER_ID,
      scopeKey,
      attachmentId: 'img-fighter',
    })
    await MediaReferenceModel.create({
      _id: randomUUID(),
      assetId: sharedAssetId,
      subjectKind: 'content',
      subjectId: WIZARD_ID,
      scopeKey,
      attachmentId: 'img-wizard',
    })

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(await ClassPatchModel.exists({ campaignId, targetId: FIGHTER_ID })).toBeNull()
    expect(await findMediaReferencesForSubject(mediaSubject(FIGHTER_ID, campaignId))).toEqual([])
    expect(await findMediaReferencesForSubject(mediaSubject(WIZARD_ID, campaignId))).toHaveLength(1)

    const [asset] = await findMediaAssetsByIds([sharedAssetId])
    expect(asset?.referenceCount).toBe(1)
  })

  it('returns stale_revision for a token from before delete-and-recreate (ABA closed)', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const catalog = await resolveCatalogForCampaign(classWriteConfig.readConfig, campaignId)
    const fighter = catalog.find((row) => row.id === FIGHTER_ID && row.catalogLayer === 'system')
    expect(fighter).toBeDefined()
    if (!fighter) throw new Error('fighter seed missing')

    const seed = contentEntityBody(fighter as unknown as Record<string, unknown>)
    const firstWrite = await updateContentEntity(
      classWriteConfig,
      campaignId,
      fighter.id,
      overlayNameOnlyUpdate({
        participantId: 'classes',
        catalogSeed: seed,
        baseline: seed,
        name: 'ABA Fighter One',
        expectedOverlayVersion: null,
      }),
    )
    const staleToken = firstWrite.overlayVersion
    expect(staleToken).toBeTruthy()

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: staleToken })
      .expect(200)

    const secondWrite = await updateContentEntity(
      classWriteConfig,
      campaignId,
      fighter.id,
      overlayNameOnlyUpdate({
        participantId: 'classes',
        catalogSeed: seed,
        baseline: seed,
        name: 'ABA Fighter Two',
        expectedOverlayVersion: null,
      }),
    )
    expect(secondWrite.overlayVersion).not.toBe(staleToken)

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: staleToken })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('stale_revision')
      })
  })

  it('prevents duplicate null-token overlay inserts under concurrency', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    const body = overlayUpdateFromBodies({
      participantId: 'feats',
      catalogSeed: alert,
      baseline: alert,
      draft: { ...alert, name: 'Concurrent Alert' },
      expectedOverlayVersion: null,
    })

    const [first, second] = await Promise.all([
      agent
        .patch(`/api/campaigns/${campaignId}/content/feats/${alert.id}`)
        .set(CSRF_HEADER, csrfToken)
        .send(body),
      agent
        .patch(`/api/campaigns/${campaignId}/content/feats/${alert.id}`)
        .set(CSRF_HEADER, csrfToken)
        .send(body),
    ])

    expect([first.status, second.status].sort()).toEqual([200, 409])
    const losing = first.status === 409 ? first : second
    // Duplicate-key path maps to stale_revision; rare races may surface as conflict.
    expect(['stale_revision', 'conflict']).toContain(losing.body.error.code)
  })

  it('races PATCH against reset so one wins and the other returns stale_revision', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    const patched = await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${alert.id}`)
      .set(CSRF_HEADER, csrfToken)
      .send(
        overlayUpdateFromBodies({
          participantId: 'feats',
          catalogSeed: alert,
          baseline: alert,
          draft: { ...alert, name: 'Race Alert' },
          expectedOverlayVersion: alert.overlayVersion,
        }),
      )
      .expect(200)

    const token = patched.body.feats.overlayVersion as string
    const gate = createResetTransactionGate()
    setContentOverlayResetTransactionTestHook({
      afterBlockerCheck: () => gate.wait,
    })

    const resetPromise = agent
      .delete(`/api/campaigns/${campaignId}/content/feats/${alert.id}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })

    await new Promise((resolve) => setTimeout(resolve, 25))

    const patchPromise = agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${alert.id}`)
      .set(CSRF_HEADER, csrfToken)
      .send(
        overlayUpdateFromBodies({
          participantId: 'feats',
          catalogSeed: alert,
          baseline: patched.body.feats,
          draft: { ...patched.body.feats, name: 'Race Alert Update' },
          expectedOverlayVersion: token,
        }),
      )

    gate.release()
    const [resetRes, patchRes] = await Promise.all([resetPromise, patchPromise])
    expect([resetRes.status, patchRes.status].sort()).toEqual([200, 409])
    const loser = resetRes.status === 409 ? resetRes : patchRes
    expect(loser.body.error.code).toBe('stale_revision')
  })

  it('rolls back patch deletion and media release when delete fails inside the transaction', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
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
      originalFilename: 'rollback.png',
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

    const generation = overlayPatchGeneration()
    const patch = { version: 1, revision: 0, set: { name: 'Rollback fighter' } }
    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation,
      patch,
    })

    await MediaReferenceModel.create({
      _id: randomUUID(),
      assetId,
      subjectKind: 'content',
      subjectId: FIGHTER_ID,
      scopeKey,
      attachmentId: 'img-rollback',
    })

    const deleteSpy = vi
      .spyOn(ClassPatchModel.collection, 'deleteOne')
      .mockImplementationOnce(() => Promise.reject(new Error('injected reset delete failure')))

    const token = encodeOverlayVersionFromPatchDocument({ generation, patch })

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(500)

    expect(await ClassPatchModel.exists({ campaignId, targetId: FIGHTER_ID })).toBeTruthy()
    expect(await findMediaReferencesForSubject(mediaSubject(FIGHTER_ID, campaignId))).toHaveLength(
      1,
    )
    const [asset] = await findMediaAssetsByIds([assetId])
    expect(asset?.referenceCount).toBe(1)

    deleteSpy.mockRestore()
  })

  it('successfully persists overlay media then releases it via reset with transactions enabled', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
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
      originalFilename: 'release.png',
      mimeType: 'image/png',
      byteSize: 128,
      orientedWidth: 1200,
      orientedHeight: 900,
      contentHash: randomUUID(),
      animated: false,
      lifecycle: 'ready',
      referenceCount: 0,
      leaseExpiresAt: new Date(Date.now() + 60_000),
    })

    const catalog = await resolveCatalogForCampaign(classWriteConfig.readConfig, campaignId)
    const fighter = catalog.find((row) => row.id === FIGHTER_ID)
    expect(fighter).toBeDefined()
    if (!fighter) throw new Error('fighter seed missing')

    const seed = contentEntityBody(fighter as unknown as Record<string, unknown>)
    const galleryMedia = {
      revision: 0,
      images: [{ id: 'img-release', assetId }],
      roles: {},
    }

    const patched = await updateContentEntity(classWriteConfig, campaignId, fighter.id, {
      ...overlayNameOnlyUpdate({
        participantId: 'classes',
        catalogSeed: seed,
        baseline: seed,
        name: 'Media Fighter',
        expectedOverlayVersion: null,
      }),
      media: galleryMedia,
      [catalogContentMediaExpectedRevisionField]: 0,
    })

    expect(await findMediaReferencesForSubject(mediaSubject(FIGHTER_ID, campaignId))).toHaveLength(
      1,
    )

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: patched.overlayVersion })
      .expect(200)

    expect(await ClassPatchModel.exists({ campaignId, targetId: FIGHTER_ID })).toBeNull()
    expect(await findMediaReferencesForSubject(mediaSubject(FIGHTER_ID, campaignId))).toEqual([])
    const [asset] = await findMediaAssetsByIds([assetId])
    expect(asset?.referenceCount).toBe(0)
  })

  it('returns stale_revision when a stale token targets a newer overlay that has blockers', async () => {
    const { agent, csrfToken, userId } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()
    const firstPatch = {
      version: 1,
      revision: 0,
      set: { name: 'Stale reset baseline' },
    }
    await ClassPatchModel.create({
      campaignId,
      targetId: FIGHTER_ID,
      generation,
      patch: firstPatch,
    })
    const staleToken = encodeOverlayVersionFromPatchDocument({ generation, patch: firstPatch })

    const blockedPatch = {
      version: 1,
      revision: 1,
      collections: {
        features: {
          kind: 'identity',
          overrides: [],
          additions: [
            { origin: 'homebrew', id: ADDED_FEATURE_ID, row: { kind: 'custom', name: 'Blocker' } },
          ],
          removedIds: [],
        },
      },
    }
    await ClassPatchModel.updateOne(
      { campaignId, targetId: FIGHTER_ID },
      { $set: { patch: blockedPatch } },
    )

    const npc = await createCampaignNpc(campaignId, userId, {
      ...minimalNpcRequestInput,
      name: 'Stale blocker bearer',
    })
    await CharacterModel.updateOne(
      { _id: npc.character.id },
      {
        $set: {
          classes: [{ classId: FIGHTER_ID, level: 1 }],
          sources: [{ grantId: ADDED_FEATURE_ID, grantRowId: createGrantRowId() }],
        },
      },
    )

    const patchBefore = await ClassPatchModel.findOne({ campaignId, targetId: FIGHTER_ID }).lean()
    expect(patchBefore).toBeTruthy()

    await agent
      .delete(`/api/campaigns/${campaignId}/content/classes/${FIGHTER_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: staleToken })
      .expect(409)
      .expect((res) => {
        expect(res.body.error.code).toBe('stale_revision')
      })

    expect(await ClassPatchModel.exists({ campaignId, targetId: FIGHTER_ID })).toBeTruthy()
  })

  it('returns postResetWriteProjectionFailed when write-response projection throws', async () => {
    const campaign = await makeSpeciesOverlayCampaign()
    const { agent, csrfToken, campaignId } = campaign
    const token = await overlayTokenForPatch(SpeciesPatchModel, campaignId, ELF_ID)
    setContentOverlayResetWriteProjectionHook(async () => {
      throw new Error('projection failed')
    })

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.species.id).toBe(ELF_ID)
    expect(res.body.postResetWriteProjectionFailed).toBe(true)
    expect(res.body.species.overlayVersion).toBeUndefined()
    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeNull()

    setContentOverlayResetWriteProjectionHook(null)
  })

  it('preserves postResetReferences when write-response projection throws after post-commit scan', async () => {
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
    setContentOverlayResetWriteProjectionHook(async () => {
      throw new Error('projection failed')
    })

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${ELF_ID}/overlay`)
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.postResetWriteProjectionFailed).toBe(true)
    expect(res.body.postResetReferences).toHaveLength(1)
    expect(await SpeciesPatchModel.exists({ campaignId, targetId: ELF_ID })).toBeNull()

    setContentOverlayResetWriteProjectionHook(null)
    setContentOverlayResetTransactionTestHook(null)
  })

  it('returns postResetWriteProjectionFailed on nested subclass DELETE when projection throws', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) throw new Error('seed subclass missing')

    const subclassGeneration = overlayPatchGeneration()
    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      generation: subclassGeneration,
      patch: { version: 1, revision: 0, set: { tagline: 'Patched champion' } },
    })

    const token = encodeOverlayVersionFromPatchDocument({
      generation: subclassGeneration,
      patch: { version: 1, revision: 0, set: { tagline: 'Patched champion' } },
    })

    setContentOverlayResetWriteProjectionHook(async () => {
      throw new Error('projection failed')
    })

    const res = await agent
      .delete(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses/${champion.id}/overlay`,
      )
      .set(CSRF_HEADER, csrfToken)
      .send({ [EXPECTED_OVERLAY_VERSION_FIELD]: token })
      .expect(200)

    expect(res.body.subclasses.id).toBe(champion.id)
    expect(res.body.postResetWriteProjectionFailed).toBe(true)
    expect(res.body.subclasses.overlayVersion).toBeUndefined()
    expect(await SubclassPatchModel.exists({ campaignId, targetId: champion.id })).toBeNull()

    setContentOverlayResetWriteProjectionHook(null)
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
