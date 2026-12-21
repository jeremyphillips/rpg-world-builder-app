import { randomUUID } from 'node:crypto'

import { beforeEach, describe, expect, it } from 'vitest'

import { CREATURE_TYPE_SET_ID, createUploadRoleAssignment } from '@rpg/contracts'

import { HttpError } from '../../../lib/http-error'
import { setMongoTransactionsEnabled } from '../../../lib/mongo-transaction'
import { createMediaAssetRecord } from '../../media'
import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { CampaignRulesetPatchModel } from '../lib/campaign-ruleset-patch.model'
import {
  createCampaignVocabularyEntry,
  deleteCampaignVocabularyEntry,
  resolveVocabularySetForCampaign,
  updateVocabularyEntry,
  vocabularyUsageContextForCampaign,
} from './vocabulary.service'

useIntegrationDb()

describe('CampaignRulesetPatch persistence', () => {
  it('upserts one document per (campaignId, rulesetId)', async () => {
    const campaign = await makeTestCampaign()

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })

    const docs = await CampaignRulesetPatchModel.find({ campaignId: campaign.id }).lean()
    expect(docs).toHaveLength(1)
    expect(docs[0]?.rulesetId).toBe('srd-cc-5.2.1')
  })

  it('updates the same patch document on subsequent writes', async () => {
    const campaign = await makeTestCampaign()

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })
    const docAfterCreate = await CampaignRulesetPatchModel.findOne({
      campaignId: campaign.id,
    }).lean()

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'golem',
      label: 'Golem',
    })
    await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'humanoid',
      {
        label: 'People',
      },
    )

    const docs = await CampaignRulesetPatchModel.find({ campaignId: campaign.id }).lean()
    expect(docs).toHaveLength(1)
    expect(String(docs[0]?._id)).toBe(String(docAfterCreate?._id))

    const creatureTypePatch = docs[0]?.vocabulary?.find(
      (entry) => entry.setId === CREATURE_TYPE_SET_ID,
    )
    expect(creatureTypePatch?.campaignEntries).toHaveLength(2)
    expect(
      creatureTypePatch?.systemEntryPatches?.find((patch) => patch.id === 'humanoid')?.label,
    ).toBe('People')
  })
})

describe('vocabulary write rules', () => {
  it('rejects duplicate ids against system and campaign entries', async () => {
    const campaign = await makeTestCampaign()

    await expect(
      createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
        setId: CREATURE_TYPE_SET_ID,
        id: 'humanoid',
        label: 'Duplicate',
      }),
    ).rejects.toMatchObject({ status: 409 })

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })

    await expect(
      createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
        setId: CREATURE_TYPE_SET_ID,
        id: 'robot',
        label: 'Another Robot',
      }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('patches and disables unreferenced system entries without deleting them', async () => {
    const campaign = await makeTestCampaign()

    const patched = await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'beast',
      {
        label: 'Wild beast',
        status: 'disabled',
      },
    )

    expect(patched.options.find((option) => option.id === 'beast')).toMatchObject({
      label: 'Wild beast',
      status: 'disabled',
      source: 'system',
    })

    await expect(
      deleteCampaignVocabularyEntry(
        vocabularyUsageContextForCampaign(campaign.id),
        CREATURE_TYPE_SET_ID,
        'beast',
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('blocks disabling referenced system entries', async () => {
    const campaign = await makeTestCampaign()

    await expect(
      updateVocabularyEntry(
        vocabularyUsageContextForCampaign(campaign.id),
        CREATURE_TYPE_SET_ID,
        'humanoid',
        {
          status: 'disabled',
        },
      ),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('edits, disables, and deletes unused campaign entries', async () => {
    const campaign = await makeTestCampaign()

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })

    const disabled = await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'robot',
      {
        status: 'disabled',
      },
    )
    expect(disabled.options.find((option) => option.id === 'robot')?.status).toBe('disabled')

    const renamed = await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'robot',
      {
        label: 'Automaton',
      },
    )
    expect(renamed.options.find((option) => option.id === 'robot')?.label).toBe('Automaton')

    const deleted = await deleteCampaignVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'robot',
    )
    expect(deleted.options.some((option) => option.id === 'robot')).toBe(false)
  })

  it('rejects languageAffinities on non-creature-type vocabulary sets', async () => {
    const campaign = await makeTestCampaign()

    await expect(
      updateVocabularyEntry(
        vocabularyUsageContextForCampaign(campaign.id),
        'conditions',
        'blinded',
        { languageAffinities: ['common'] },
      ),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('omits system patch languageAffinities when chips match seed defaults', async () => {
    const campaign = await makeTestCampaign()

    await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'dragon',
      { languageAffinities: ['draconic'] },
    )

    const doc = await CampaignRulesetPatchModel.findOne({ campaignId: campaign.id }).lean()
    const patch = doc?.vocabulary?.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
    expect(
      patch?.systemEntryPatches?.find((entry) => entry.id === 'dragon')?.languageAffinities,
    ).toBeUndefined()
  })

  it('patches dragon monster recommendations with partial fields and seed reset semantics', async () => {
    const campaign = await makeTestCampaign()
    const ctx = vocabularyUsageContextForCampaign(campaign.id)

    const partial = await updateVocabularyEntry(ctx, CREATURE_TYPE_SET_ID, 'dragon', {
      monsterRecommendations: {
        senseIds: ['darkvision'],
        actionFamilies: [],
      },
    })

    const dragon = partial.options.find((option) => option.id === 'dragon')
    expect(dragon?.monsterRecommendations).toEqual({
      senseIds: ['darkvision'],
      skillRefs: ['perception', 'stealth'],
      actionFamilies: [],
    })

    const doc = await CampaignRulesetPatchModel.findOne({ campaignId: campaign.id }).lean()
    const patch = doc?.vocabulary?.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
    expect(
      patch?.systemEntryPatches?.find((entry) => entry.id === 'dragon')?.monsterRecommendations,
    ).toEqual({
      actionFamilies: [],
      senseIds: ['darkvision'],
    })

    const restored = await updateVocabularyEntry(ctx, CREATURE_TYPE_SET_ID, 'dragon', {
      monsterRecommendations: {
        senseIds: ['darkvision', 'blindsight'],
        actionFamilies: [{ definitionId: 'save', familyId: 'breath-weapon' }],
      },
    })
    expect(
      restored.options.find((option) => option.id === 'dragon')?.monsterRecommendations,
    ).toEqual({
      senseIds: ['darkvision', 'blindsight'],
      skillRefs: ['perception', 'stealth'],
      actionFamilies: [{ definitionId: 'save', familyId: 'breath-weapon' }],
    })
  })

  it('rejects monsterRecommendations on non-creature-type vocabulary sets', async () => {
    const campaign = await makeTestCampaign()

    await expect(
      updateVocabularyEntry(
        vocabularyUsageContextForCampaign(campaign.id),
        'conditions',
        'blinded',
        { monsterRecommendations: { senseIds: ['darkvision'] } },
      ),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('clears and restores dragon seed language affinities through patches', async () => {
    const campaign = await makeTestCampaign()
    const ctx = vocabularyUsageContextForCampaign(campaign.id)

    const cleared = await updateVocabularyEntry(ctx, CREATURE_TYPE_SET_ID, 'dragon', {
      languageAffinities: [],
    })
    expect(cleared.options.find((option) => option.id === 'dragon')?.languageAffinities).toEqual([])

    const restored = await updateVocabularyEntry(ctx, CREATURE_TYPE_SET_ID, 'dragon', {
      languageAffinities: ['draconic'],
    })
    expect(restored.options.find((option) => option.id === 'dragon')?.languageAffinities).toEqual([
      'draconic',
    ])

    const doc = await CampaignRulesetPatchModel.findOne({ campaignId: campaign.id }).lean()
    const patch = doc?.vocabulary?.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
    expect(
      patch?.systemEntryPatches?.find((entry) => entry.id === 'dragon')?.languageAffinities,
    ).toBeUndefined()
  })

  it('attaches usage counts from registered resolvers', async () => {
    const campaign = await makeTestCampaign()
    const set = await resolveVocabularySetForCampaign(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
    )

    for (const option of set.options) {
      expect(option.usedBy).toBeGreaterThanOrEqual(0)
    }

    const humanoid = set.options.find((option) => option.id === 'humanoid')
    expect(humanoid?.usedBy).toBeGreaterThan(0)
  })

  it('allows delete while usage stub reports zero references', async () => {
    const campaign = await makeTestCampaign()

    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })

    await expect(
      deleteCampaignVocabularyEntry(
        vocabularyUsageContextForCampaign(campaign.id),
        CREATURE_TYPE_SET_ID,
        'robot',
      ),
    ).resolves.toBeDefined()
  })
})

async function seedCampaignMediaAsset(campaignId: string) {
  const assetId = randomUUID()
  await createMediaAssetRecord({
    _id: assetId,
    sessionId: randomUUID(),
    scopeKind: 'campaign-content',
    scopeKey: `campaign-content:${campaignId}`,
    campaignId,
    createdByUserId: 'user-1',
    storageKey: `media/${assetId}/original.png`,
    originalFilename: 'emblem.png',
    mimeType: 'image/png',
    byteSize: 128,
    orientedWidth: 1254,
    orientedHeight: 1254,
    contentHash: randomUUID(),
    animated: false,
    lifecycle: 'ready',
    referenceCount: 0,
    leaseExpiresAt: new Date(Date.now() + 60_000),
  })
  return assetId
}

describe('vocabulary entry media', () => {
  beforeEach(() => {
    setMongoTransactionsEnabled(true)
  })

  it('persists emblem media on a system spell school alongside other entry fields', async () => {
    const campaign = await makeTestCampaign()
    const ctx = vocabularyUsageContextForCampaign(campaign.id)
    const assetId = await seedCampaignMediaAsset(campaign.id)

    const updated = await updateVocabularyEntry(ctx, 'spell-schools', 'abjuration', {
      media: {
        revision: 0,
        images: [{ id: 'img-1', assetId, alt: 'Custom abjuration emblem' }],
        roles: { emblem: createUploadRoleAssignment('img-1') },
      },
      expectedMediaRevision: 0,
      label: 'Abjuration magic',
    })

    const abjuration = updated.options.find((option) => option.id === 'abjuration')
    expect(abjuration?.label).toBe('Abjuration magic')
    expect(abjuration?.media?.revision).toBe(1)
    expect(abjuration?.media?.roles.emblem?.source.kind).toBe('upload')
  })

  it('rejects stale vocabulary media revisions', async () => {
    const campaign = await makeTestCampaign()
    const ctx = vocabularyUsageContextForCampaign(campaign.id)
    const assetId = await seedCampaignMediaAsset(campaign.id)

    await expect(
      updateVocabularyEntry(ctx, 'spell-schools', 'evocation', {
        media: {
          revision: 0,
          images: [{ id: 'img-1', assetId }],
          roles: { emblem: createUploadRoleAssignment('img-1') },
        },
        expectedMediaRevision: 2,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'stale_revision' })
  })
})

describe('resolveVocabularySetForCampaign', () => {
  it('merges seed and patch entries for members', async () => {
    const campaign = await makeTestCampaign()

    await updateVocabularyEntry(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
      'fey',
      {
        status: 'disabled',
      },
    )
    await createCampaignVocabularyEntry(vocabularyUsageContextForCampaign(campaign.id), {
      setId: CREATURE_TYPE_SET_ID,
      id: 'robot',
      label: 'Robot',
    })

    const set = await resolveVocabularySetForCampaign(
      vocabularyUsageContextForCampaign(campaign.id),
      CREATURE_TYPE_SET_ID,
    )
    expect(set.options.find((option) => option.id === 'fey')?.status).toBe('disabled')
    expect(set.options.find((option) => option.id === 'robot')?.source).toBe('campaign')
  })

  it('throws when the campaign does not exist', async () => {
    await expect(
      resolveVocabularySetForCampaign(
        vocabularyUsageContextForCampaign('000000000000000000000000'),
        CREATURE_TYPE_SET_ID,
      ),
    ).rejects.toBeInstanceOf(HttpError)
  })
})
