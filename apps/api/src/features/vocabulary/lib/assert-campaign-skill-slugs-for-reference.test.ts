import { describe, expect, it } from 'vitest'

import { CREATURE_TYPE_SET_ID } from '@rpg/contracts'

import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { createHomebrewContent } from '../../content/lib/content-write.service'
import { skillProficiencyWriteConfig } from '../../content/skill-proficiencies/skill-proficiencies.config'
import { assertMonsterRecommendationSkillRefsInCampaign } from './assert-campaign-skill-slugs-for-reference'
import {
  updateVocabularyEntry,
  vocabularyUsageContextForCampaign,
} from '../sets/vocabulary.service'

useIntegrationDb()

describe('assertMonsterRecommendationSkillRefsInCampaign', () => {
  it('accepts seed skill slugs from the campaign catalog', async () => {
    const { id: campaignId } = await makeTestCampaign({ name: 'Skills' })

    await expect(
      assertMonsterRecommendationSkillRefsInCampaign(campaignId, ['perception', 'stealth']),
    ).resolves.toBeUndefined()
  })

  it('rejects unknown skill slugs with nested issue paths', async () => {
    const { id: campaignId } = await makeTestCampaign({ name: 'Unknown skill' })

    await expect(
      assertMonsterRecommendationSkillRefsInCampaign(campaignId, ['not-a-real-skill']),
    ).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
      details: {
        issues: [
          expect.objectContaining({
            path: 'monsterRecommendations.skillRefs.0',
            code: 'unknown_skill',
          }),
        ],
      },
    })
  })

  it('rejects draft skills that are not referenceable in the campaign', async () => {
    const { id: campaignId } = await makeTestCampaign({ name: 'Draft skill' })
    const draftSlug = 'vocab-recommendation-draft-skill'

    const created = await createHomebrewContent(
      skillProficiencyWriteConfig,
      campaignId,
      {
        slug: draftSlug,
        name: 'Draft Skill',
        ability: 'wis',
        examples: ['Test'],
      },
      { status: 'draft' },
    )
    expect(created.status).toBe('draft')

    await expect(
      assertMonsterRecommendationSkillRefsInCampaign(campaignId, [created.slug]),
    ).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
      details: {
        issues: [
          expect.objectContaining({
            path: 'monsterRecommendations.skillRefs.0',
            code: 'skill_not_referenceable',
          }),
        ],
      },
    })
  })
})

describe('updateVocabularyEntry monsterRecommendations.skillRefs', () => {
  it('persists valid seed skill slugs on creature types', async () => {
    const campaign = await makeTestCampaign()
    const ctx = vocabularyUsageContextForCampaign(campaign.id)

    const updated = await updateVocabularyEntry(ctx, CREATURE_TYPE_SET_ID, 'undead', {
      monsterRecommendations: { skillRefs: ['perception'] },
    })

    expect(
      updated.options.find((option) => option.id === 'undead')?.monsterRecommendations,
    ).toMatchObject({
      skillRefs: ['perception'],
    })
  })
})
