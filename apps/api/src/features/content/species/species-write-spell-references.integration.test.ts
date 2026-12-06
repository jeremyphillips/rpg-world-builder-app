import { describe, expect, it } from 'vitest'

import { getSpeciesBySlug } from '@rpg/catalog/species'
import { getMonsterBySlug } from '@rpg/catalog/monsters'

import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { HttpError } from '../../../lib/http-error'
import type { ContentWriteContext } from '../lib/content-write-config'
import { resolveCatalogForCampaign } from '../content.service'
import { promoteContentToPublished } from '../lib/content-status.service'
import { createHomebrewContent, updateContentEntity } from '../lib/content-write.service'
import { HomebrewSpeciesModel } from './homebrew-species.model'
import { SpeciesPatchModel } from './species-patch.model'
import { speciesContentConfig, speciesWriteConfig } from './species.config'
import { speciesValidateBeforeWrite } from './species-write-hooks'

useIntegrationDb()

describe('species write spell references', () => {
  it('rejects publish writes with unknown heritage spell ids', async () => {
    const campaign = await makeTestCampaign()
    const tiefling = getSpeciesBySlug('srd-cc-5.2.1', 'tiefling')
    expect(tiefling?.heritage).toBeDefined()
    if (!tiefling?.heritage) throw new Error('expected tiefling heritage seed')

    const body = {
      creatureType: tiefling.creatureType,
      sizes: tiefling.sizes,
      movement: tiefling.movement,
      heritage: {
        ...tiefling.heritage,
        options: tiefling.heritage.options.map((option, index) => {
          if (index !== 0 || option.kind !== 'custom') return option
          return {
            ...option,
            grantGroups: option.grantGroups?.map((group, groupIndex) => ({
              ...group,
              grants: group.grants?.map((grant, grantIndex) =>
                index === 0 && groupIndex === 0 && grantIndex === 0 && grant.kind === 'spells'
                  ? { ...grant, spellIds: ['srd-cc-5.2.1:bogus-spell-reference'] }
                  : grant,
              ),
            })),
          }
        }),
      },
    }

    const writeCtx: ContentWriteContext = {
      campaignId: campaign.id,
      rulesetId: 'srd-cc-5.2.1',
      mode: 'create',
      validationIntent: 'publish',
      input: body,
      normalized: body,
      effectiveBody: body,
    }

    try {
      await speciesValidateBeforeWrite(writeCtx)
      throw new Error('expected validation_error')
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError)
      const httpError = error as HttpError
      expect(httpError.code).toBe('validation_error')
      expect(httpError.details).toEqual({
        issues: [
          expect.objectContaining({
            code: 'unknown_spell',
            path: expect.stringMatching(
              /heritage\.options\.\d+\.grantGroups\.\d+\.grants\.\d+\.spellIds/,
            ),
          }),
        ],
      })
    }
  })
})

describe('species save lifecycle through registered writes', () => {
  const ruleset = 'srd-cc-5.2.1'
  const dwarf = getSpeciesBySlug(ruleset, 'dwarf')
  const breath = getMonsterBySlug(ruleset, 'hell-hound').actions.find(
    (action) => action.kind === 'save',
  )
  if (!breath) throw new Error('Expected a Hell Hound saving throw')
  const saveTrait = {
    id: 'save-entry',
    kind: 'save',
    name: 'Warning roar',
    resolution: {
      ...breath.resolution,
      method: { kind: 'saving-throw', ability: 'wis', dcSource: { kind: 'fixed', dc: 12 } },
    },
  }
  const speciesInput = {
    name: 'Save lifecycle species',
    creatureType: dwarf.creatureType,
    sizes: dwarf.sizes,
    movement: dwarf.movement,
  }
  const heritage = { id: 'legacy', name: 'Legacy', options: [saveTrait] }

  it('persists a blank and partial draft through catalog read, then promotes the completed row', async () => {
    const campaign = await makeTestCampaign()
    const blank = { id: saveTrait.id, kind: 'save' }
    const draft = await createHomebrewContent(
      speciesWriteConfig,
      campaign.id,
      {
        ...speciesInput,
        traits: [blank],
      },
      { status: 'draft' },
    )
    expect(draft.traits).toEqual([blank])

    const partial = { ...blank, name: saveTrait.name }
    await updateContentEntity(speciesWriteConfig, campaign.id, draft.id, { traits: [partial] })
    const reloaded = (await resolveCatalogForCampaign(speciesContentConfig, campaign.id)).find(
      (row) => row.id === draft.id,
    )
    expect(reloaded?.traits).toEqual([partial])
    await expect(
      promoteContentToPublished(speciesWriteConfig, campaign.id, draft.id),
    ).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
    })

    const completed = await updateContentEntity(speciesWriteConfig, campaign.id, draft.id, {
      traits: [saveTrait],
    })
    const ready = speciesWriteConfig.storedSchema.safeParse({ ...completed, status: 'published' })
    expect(ready.error?.issues).toBeUndefined()
    const published = await promoteContentToPublished(speciesWriteConfig, campaign.id, draft.id)
    expect(published).toMatchObject({ status: 'published', traits: [saveTrait] })
  })

  it('does not publish a draft changed while checking references', async () => {
    const campaign = await makeTestCampaign()
    const draft = await createHomebrewContent(
      speciesWriteConfig,
      campaign.id,
      {
        ...speciesInput,
        traits: [saveTrait],
      },
      { status: 'draft' },
    )
    const mutation = { traits: [{ id: saveTrait.id, kind: 'save' }] }
    const racingConfig = {
      ...speciesWriteConfig,
      validateBeforeWrite: async () => {
        await HomebrewSpeciesModel.updateOne(
          { _id: draft.id },
          { $set: { ...mutation, updatedAt: new Date(Date.now() + 1000) } },
          { timestamps: false },
        )
      },
    }
    await expect(
      promoteContentToPublished(racingConfig, campaign.id, draft.id),
    ).rejects.toMatchObject({
      status: 409,
      code: 'stale_revision',
    })
    expect(await HomebrewSpeciesModel.findById(draft.id).lean()).toMatchObject({
      status: 'draft',
      ...mutation,
    })
  })

  it('rejects a Save heritage on published create, update, promotion and system overlay', async () => {
    const campaign = await makeTestCampaign()
    await expect(
      createHomebrewContent(speciesWriteConfig, campaign.id, {
        ...speciesInput,
        traits: [],
        heritage,
      }),
    ).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ path: ['heritage', 'options', 0, 'kind'] }),
      ]),
    })
    expect(await HomebrewSpeciesModel.countDocuments({ campaignId: campaign.id })).toBe(0)

    const published = await createHomebrewContent(speciesWriteConfig, campaign.id, {
      ...speciesInput,
      traits: [],
    })
    const readPublished = () => HomebrewSpeciesModel.findById(published.id).lean()
    const publishedBefore = await readPublished()
    await expect(
      updateContentEntity(speciesWriteConfig, campaign.id, published.id, { heritage }),
    ).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ path: ['heritage', 'options', 0, 'kind'] }),
      ]),
    })
    expect(await readPublished()).toEqual(publishedBefore)

    const draft = await createHomebrewContent(
      speciesWriteConfig,
      campaign.id,
      {
        ...speciesInput,
        name: 'Legacy draft',
        traits: [],
        heritage,
      },
      { status: 'draft' },
    )
    const draftBefore = await HomebrewSpeciesModel.findById(draft.id).lean()
    await expect(
      promoteContentToPublished(speciesWriteConfig, campaign.id, draft.id),
    ).rejects.toMatchObject({
      status: 400,
      details: {
        issues: expect.arrayContaining([
          expect.objectContaining({ path: 'heritage.options.0.kind' }),
        ]),
      },
    })
    expect(await HomebrewSpeciesModel.findById(draft.id).lean()).toEqual(draftBefore)

    await expect(
      updateContentEntity(speciesWriteConfig, campaign.id, dwarf.id, { heritage }),
    ).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ path: ['heritage', 'options', 0, 'kind'] }),
      ]),
    })
    expect(
      await SpeciesPatchModel.countDocuments({ campaignId: campaign.id, targetId: dwarf.id }),
    ).toBe(0)
  })
})
