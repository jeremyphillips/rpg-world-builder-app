import { skillSlugsFromClassChoices } from '@rpg/contracts'

import { createCampaign } from '../../campaign'
import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { makeTestUser } from '../../../test/fixtures/users'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import {
  overlayUpdateFromBodies,
  seedStoredOverlayOnPatchModel,
} from '../../../test/helpers/system-overlay-write'
import { ClassPatchModel } from '../classes/class-patch.model'
import { HomebrewClassModel } from '../classes/homebrew-class.model'
import { classContentConfig, classWriteConfig } from '../classes/classes.config'
import { resolveClassesForCampaign } from '../classes/derive-classes-catalog'
import { resolveCatalogForCampaign } from '../content.service'
import { updateContentEntity } from './content-write.service'
import { contentEntityBody } from './resolve-system-overlay.lib'
import type { ContentTypeConfig } from './content-type-config'

useIntegrationDb()

const FIGHTER_ID = 'srd-cc-5.2.1:fighter'

async function fighterSeedBody(campaignId: string) {
  const catalog = await resolveCatalogForCampaign(classContentConfig, campaignId)
  const fighter = catalog.find((row) => row.id === FIGHTER_ID)
  if (!fighter) throw new Error('fighter seed missing')
  return { fighter, seed: contentEntityBody(fighter as unknown as Record<string, unknown>) }
}

describe('resolveCatalogForCampaign (classes)', () => {
  it('returns the unmodified system catalog when a campaign has no patches or homebrew', async () => {
    const campaign = await makeTestCampaign()
    const classes = await resolveClassesForCampaign(campaign.id)

    expect(classes).toHaveLength(12)
    expect(classes.find((c) => c.id === FIGHTER_ID)?.hitDie).toBe(10)
    expect(classes.every((c) => c.catalogLayer === 'system')).toBe(true)
    const fighter = classes.find((c) => c.slug === 'fighter')!
    expect(skillSlugsFromClassChoices(fighter).length).toBeGreaterThan(0)
  })

  it('deep-merges a campaign overlay patch onto the system class', async () => {
    const campaign = await makeTestCampaign()
    const { fighter, seed } = await fighterSeedBody(campaign.id)
    await updateContentEntity(classWriteConfig, campaign.id, fighter.id, {
      ...overlayUpdateFromBodies({
        participantId: 'classes',
        catalogSeed: seed,
        baseline: seed,
        draft: { ...seed, hitDie: 12, description: 'House-ruled fighter.' },
      }),
    })

    const classes = await resolveCatalogForCampaign(classContentConfig, campaign.id)
    const patched = classes.find((c) => c.id === FIGHTER_ID)

    expect(patched?.hitDie).toBe(12)
    expect(patched?.description).toBe('House-ruled fighter.')
    // Untouched fields survive the merge.
    expect(patched?.proficiencies.savingThrows).toEqual(['str', 'con'])
  })

  it('appends a campaign homebrew class to the resolved catalog', async () => {
    const campaign = await makeTestCampaign()
    await HomebrewClassModel.create({
      slug: 'blood-hunter',
      rulesetId: 'srd-cc-5.2.1',
      campaignId: campaign.id,
      name: 'Blood Hunter',
      primaryAbilities: ['str'],
      hitDie: 10,
      proficiencies: {
        savingThrows: ['str', 'con'],
        armor: { categories: ['light', 'medium'], items: [] },
        weapons: { categories: ['simple', 'martial'], items: [] },
        skills: { categories: [], items: [] },
      },
      characterCreation: {
        proficiencies: {
          skills: {
            choices: [{ id: 'class-skills', choose: 2, from: ['athletics', 'stealth'] }],
          },
        },
      },
      features: [],
    })

    const classes = await resolveClassesForCampaign(campaign.id)
    const homebrew = classes.find((c) => c.slug === 'blood-hunter')

    expect(classes).toHaveLength(13)
    expect(homebrew?.catalogLayer).toBe('homebrew')
    expect(homebrew?.campaignId).toBe(campaign.id)
    expect(homebrew?.proficiencies.skills).toEqual({ categories: [], items: [] })
    expect(homebrew?.characterCreation?.proficiencies?.skills?.choices?.[0]?.from).toEqual([
      'athletics',
      'stealth',
    ])
  })

  it('resolves campaign-authored content without a bundled system capability', async () => {
    const campaign = await makeTestCampaign()
    const campaignAuthored = {
      id: 'campaign:organization',
      slug: 'organization',
      catalogLayer: 'homebrew' as const,
    }
    const config: ContentTypeConfig<typeof campaignAuthored> = {
      type: 'campaign-authored',
      loadHomebrew: async () => [campaignAuthored],
    }

    await expect(resolveCatalogForCampaign(config, campaign.id)).resolves.toEqual([
      campaignAuthored,
    ])
  })

  it('preserves characterCreation skill choices when a patch only touches proficiencies.skills', async () => {
    const campaign = await makeTestCampaign()
    const { fighter, seed } = await fighterSeedBody(campaign.id)
    const draft = {
      ...seed,
      proficiencies: {
        ...(seed.proficiencies as Record<string, unknown>),
        skills: { categories: [], items: [] },
      },
    }
    await updateContentEntity(classWriteConfig, campaign.id, fighter.id, {
      ...overlayUpdateFromBodies({
        participantId: 'classes',
        catalogSeed: seed,
        baseline: seed,
        draft,
      }),
    })

    const fighterResolved = (await resolveClassesForCampaign(campaign.id)).find(
      (c) => c.slug === 'fighter',
    )!

    expect(fighterResolved.proficiencies.skills).toEqual({ categories: [], items: [] })
    expect(fighterResolved.characterCreation?.proficiencies?.skills?.choices?.[0]?.from).toEqual([
      'acrobatics',
      'athletics',
      'history',
      'intimidation',
      'perception',
    ])
  })

  it('scopes patches and homebrew to their own campaign', async () => {
    const a = await makeTestCampaign({ name: 'Catalog' })
    const ownerB = await makeTestUser({ email: 'b@example.com', displayName: 'B' })
    const { campaign: b } = await createCampaign({ name: 'Other', createdBy: ownerB.id })

    const { seed } = await fighterSeedBody(a.id)
    await seedStoredOverlayOnPatchModel({
      patchModel: ClassPatchModel,
      campaignId: a.id,
      targetId: FIGHTER_ID,
      participantId: 'classes',
      catalogSeed: seed,
      baseline: seed,
      draft: { ...seed, hitDie: 12 },
    })

    const classesB = await resolveCatalogForCampaign(classContentConfig, b.id)
    expect(classesB.find((c) => c.id === FIGHTER_ID)?.hitDie).toBe(10)
    expect(classesB).toHaveLength(12)
  })

  it('throws 404 for an unknown campaign', async () => {
    await expect(
      resolveCatalogForCampaign(classContentConfig, '507f1f77bcf86cd799439011'),
    ).rejects.toMatchObject({ status: 404 })
  })
})
