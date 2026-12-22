import { describe, expect, it } from 'vitest'

import { HttpError } from '../../../lib/http-error'
import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { CampaignRulesetPatchModel } from './campaign-ruleset-patch.model'
import { CREATURE_TYPE_SET_ID } from '@rpg/contracts'
import { persistVocabularySetPatch } from './vocabulary-set-patch-persistence.lib'

useIntegrationDb()

describe('persistVocabularySetPatch', () => {
  it('throws conflict when the expected vocabulary snapshot is stale', async () => {
    const campaign = await makeTestCampaign()

    await persistVocabularySetPatch(
      campaign.id,
      'srd-cc-5.2.1',
      {
        setId: CREATURE_TYPE_SET_ID,
        systemEntryPatches: [
          { id: 'dragon', monsterRecommendations: { senseIds: ['darkvision'] } },
        ],
      },
      [],
    )

    await expect(
      persistVocabularySetPatch(
        campaign.id,
        'srd-cc-5.2.1',
        {
          setId: CREATURE_TYPE_SET_ID,
          systemEntryPatches: [{ id: 'beast', label: 'Wild beasts' }],
        },
        [],
      ),
    ).rejects.toMatchObject({ status: 409, code: 'conflict' })

    const doc = await CampaignRulesetPatchModel.findOne({ campaignId: campaign.id }).lean()
    expect(
      doc?.vocabulary
        ?.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
        ?.systemEntryPatches?.find((entry) => entry.id === 'dragon'),
    ).toBeDefined()
    expect(
      doc?.vocabulary
        ?.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
        ?.systemEntryPatches?.find((entry) => entry.id === 'beast'),
    ).toBeUndefined()
  })

  it('rejects empty snapshots when another writer already created the patch document', async () => {
    const campaign = await makeTestCampaign()

    await CampaignRulesetPatchModel.create({
      campaignId: campaign.id,
      rulesetId: 'srd-cc-5.2.1',
      vocabulary: [{ setId: CREATURE_TYPE_SET_ID, systemEntryPatches: [{ id: 'dragon' }] }],
    })

    await expect(
      persistVocabularySetPatch(campaign.id, 'srd-cc-5.2.1', { setId: CREATURE_TYPE_SET_ID }, []),
    ).rejects.toBeInstanceOf(HttpError)
  })
})
