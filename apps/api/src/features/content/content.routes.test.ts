import request, { type Agent } from 'supertest'

import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { loadSeedClasses, loadSeedSubclasses } from '@rpg/catalog/classes'
import { ClassPatchModel } from './classes/class-patch.model'
import { FeatPatchModel } from './feats/feat-patch.model'
import { MonsterPatchModel } from './monsters/monster-patch.model'
import { SubclassPatchModel } from './subclasses/subclass-patch.model'
import { describe, expect, it } from 'vitest'

import {
  ACTION_BATCH_VALIDATE_FAILURE_MESSAGES,
  ACTION_VALIDATE_BATCH_TARGET_LIMIT,
  CHILL_TOUCH_RESOLUTION,
  CONTENT_CATALOG_PLAY_SCOPE,
  CONTENT_CATALOG_REFERENCE_SCOPE,
  CONTENT_CATALOG_SCOPE_QUERY,
  CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY,
  CONTENT_PLAY_ACTOR_KIND_QUERY,
  ELDRITCH_BLAST_RESOLUTION,
  createGrantRowId,
} from '@rpg/contracts'

import { CSRF_HEADER } from '../../lib/cookies'
import { createPcRecord } from '../character'
import { createTestCampaign, registerAndLoginTestUser } from '../../test/auth-agent'
import { registerCampaignMember } from '../../test/helpers/campaign-membership'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { minimalNpcRequestInput } from '../../test/fixtures/npcs'
import {
  seedCharacterParticipation,
  setMembershipControlledPcs,
} from '../../test/helpers/campaign-participation'
import { overlayUpdateFromBodies } from '../../test/helpers/system-overlay-write'
import { useIntegrationApp } from '../../test/setup/integration-app'

const getApp = useIntegrationApp()

async function registerAndLogin(): Promise<{ agent: Agent; csrfToken: string }> {
  return registerAndLoginTestUser(getApp())
}

describe('content list routes', () => {
  it('returns resolved classes for campaign members', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/classes`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(Array.isArray(res.body.classes)).toBe(true)
    expect(res.body.classes.length).toBeGreaterThan(0)
    expect(res.body.classes[0].campaignAccess).toMatchObject({
      available: true,
      visibilityMode: 'all_players',
      effectiveAudience: 'all_players',
    })
    expect(Array.isArray(res.body.classes[0].subclasses)).toBe(true)
  })

  it('includes subclass summaries on fighter list rows', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/classes`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const fighter = res.body.classes.find(
      (characterClass: { slug: string }) => characterClass.slug === 'fighter',
    )
    expect(fighter).toBeDefined()
    expect(fighter.subclasses.length).toBeGreaterThan(0)
    expect(fighter.subclasses[0]).toMatchObject({
      id: expect.any(String),
      name: expect.any(String),
    })
  })

  it('returns resolved spells with the registry response key', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(Array.isArray(res.body.spells)).toBe(true)
    expect(res.body.spells.length).toBeGreaterThan(0)
  })

  it('returns skill proficiencies under the camelCase response key', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/skill-proficiencies`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(Array.isArray(res.body.skillProficiencies)).toBe(true)
    expect(res.body.skillProficiencies.length).toBeGreaterThan(0)
  })

  it('returns catalog subclasses for a system class', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/srd-cc-5.2.1:fighter/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(Array.isArray(res.body.subclasses)).toBe(true)
    expect(res.body.subclasses.length).toBeGreaterThan(0)
  })

  it('returns 404 for unknown content types', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    await agent
      .get(`/api/campaigns/${campaignId}/content/not-a-type`)
      .set(CSRF_HEADER, csrfToken)
      .expect(404)
  })

  it('requires authentication for content reads', async () => {
    await request(getApp())
      .get('/api/campaigns/000000000000000000000000/content/classes')
      .expect(401)
  })

  it('attaches usedBy usage fields on list responses for registered surfaces', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/species`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.usageSummaryLabels).toEqual({
      singular: 'character',
      plural: 'characters',
    })
    expect(res.body.overviewUsageScope).toBe('characters')
    expect(typeof res.body.species[0].usedBy).toBe('number')
  })

  it('returns content entry usage with derived usedBy count', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/species`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const speciesId = listRes.body.species[0].id as string

    const usageRes = await agent
      .get(`/api/campaigns/${campaignId}/content/species/${speciesId}/usage`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(usageRes.body.usage).toMatchObject({
      references: expect.any(Array),
      usedBy: usageRes.body.usage.references.length,
    })
  })
})

describe('content draft visibility', () => {
  const minimalFeatInput = {
    slug: 'draft-visibility-feat',
    name: 'Draft Visibility Feat',
    category: 'origin' as const,
    repeatable: { allowed: false },
  }

  it('includes drafts in list responses for campaign managers', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp(), {
      email: 'draft-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, status: 'draft' })
      .expect(201)

    const draftId = createRes.body.feats.id as string

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(listRes.body.feats.some((feat: { id: string }) => feat.id === draftId)).toBe(true)
  })

  it('excludes drafts from list responses for non-manager campaign members', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'draft-owner-2@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const createRes = await owner.agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ ...minimalFeatInput, slug: 'draft-hidden-feat', status: 'draft' })
      .expect(201)

    const draftId = createRes.body.feats.id as string
    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'draft-pc@example.com',
      campaignRole: 'pc',
    })

    const listRes = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)

    expect(listRes.body.feats.some((feat: { id: string }) => feat.id === draftId)).toBe(false)
  })
})

describe('content draft write routes', () => {
  const draftCreateCases = [
    {
      routeKey: 'classes',
      responseKey: 'classes',
      input: { slug: 'route-draft-class', name: '', hitDie: 8, status: 'draft' as const },
    },
    {
      routeKey: 'equipment',
      responseKey: 'equipment',
      input: {
        slug: 'route-draft-armor',
        kind: 'armor' as const,
        name: '',
        status: 'draft' as const,
      },
    },
    {
      routeKey: 'feats',
      responseKey: 'feats',
      input: {
        slug: 'route-draft-feat',
        name: '',
        repeatable: { allowed: false },
        status: 'draft' as const,
      },
    },
    {
      routeKey: 'skill-proficiencies',
      responseKey: 'skillProficiencies',
      input: { slug: 'route-draft-skill', name: '', status: 'draft' as const },
    },
    {
      routeKey: 'species',
      responseKey: 'species',
      input: {
        slug: 'route-draft-species',
        name: '',
        creatureType: 'humanoid',
        status: 'draft' as const,
      },
    },
    {
      routeKey: 'spells',
      responseKey: 'spells',
      input: {
        slug: 'route-draft-spell',
        name: '',
        school: 'evocation',
        status: 'draft' as const,
      },
    },
  ] as const

  it.each(draftCreateCases)(
    'creates an incomplete $routeKey draft via POST',
    async ({ routeKey, responseKey, input }) => {
      const { agent, csrfToken } = await registerAndLogin()
      const campaignId = await createTestCampaign(agent, csrfToken)

      const res = await agent
        .post(`/api/campaigns/${campaignId}/content/${routeKey}`)
        .set(CSRF_HEADER, csrfToken)
        .send(input)
        .expect(201)

      const entity = res.body[responseKey] as { id: string; status: string; catalogLayer: string }
      expect(entity.catalogLayer).toBe('homebrew')
      expect(entity.status).toBe('draft')
      expect(entity.id).toBeTruthy()
    },
  )

  it('retains distinct species trait and heritage grants through a name-only edit', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const route = `/api/campaigns/${campaignId}/content/species`
    const fixed = [
      { grants: [{ id: createGrantRowId(), kind: 'languages', languageIds: ['common'] }] },
    ]
    const pool = [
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
        name: 'Grant species',
        creatureType: 'humanoid',
        sizes: ['medium'],
        movement: { walk: 30 },
        traits: [{ kind: 'grant', id: 'fixed', grantGroups: fixed }],
        heritage: {
          id: 'legacy',
          name: 'Legacy',
          options: [
            {
              kind: 'custom',
              id: 'option',
              name: 'Custom legacy',
              grantGroups: pool,
            },
          ],
        },
      })
      .expect(201)
    const id = created.body.species.id as string
    await agent
      .patch(`${route}/${id}`)
      .set(CSRF_HEADER, csrfToken)
      .send({ name: 'Renamed grant species' })
      .expect(200)
    const listing = await agent.get(route).expect(200)
    const read = listing.body.species.find((record: { id: string }) => record.id === id)
    expect(read?.traits).toMatchObject([{ kind: 'grant', grantGroups: fixed }])
    expect(read?.heritage.options).toMatchObject([{ kind: 'custom', grantGroups: pool }])
  })

  it('round-trips a species Save from draft through publication using the HTTP routes', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const speciesPath = `/api/campaigns/${campaignId}/content/species`
    const row = { id: 'save-row', kind: 'save' }
    const created = await agent
      .post(speciesPath)
      .set(CSRF_HEADER, csrfToken)
      .send({
        name: 'Draft Save Species',
        status: 'draft',
        creatureType: 'humanoid',
        sizes: ['medium'],
        movement: { walk: 30 },
        traits: [row],
      })
      .expect(201)
    expect(created.body.species.traits).toEqual([row])
    const editPath = `${speciesPath}/${created.body.species.id}`
    const partial = {
      ...row,
      name: 'Warning Roar',
      resolution: { method: { kind: 'saving-throw', ability: 'wis' } },
    }
    const updated = await agent
      .patch(editPath)
      .set(CSRF_HEADER, csrfToken)
      .send({
        traits: [partial],
      })
      .expect(200)
    expect(updated.body.species.traits).toMatchObject([partial])

    const blocked = await agent.post(`${editPath}/publish`).set(CSRF_HEADER, csrfToken).expect(400)
    expect(blocked.body.error.code).toBe('validation_error')
    const drafted = await agent.get(speciesPath).expect(200)
    expect(
      drafted.body.species.find(
        (species: { id: string }) => species.id === created.body.species.id,
      ),
    ).toMatchObject({ status: 'draft', traits: [partial] })

    const breath = getMonsterBySlug('srd-cc-5.2.1', 'hell-hound').actions.find(
      (action) => action.kind === 'save',
    )
    if (!breath) throw new Error('Expected a Hell Hound saving throw')
    const complete = {
      ...partial,
      resolution: {
        ...breath.resolution,
        method: { kind: 'saving-throw', ability: 'wis', dcSource: { kind: 'fixed', dc: 12 } },
      },
    }
    await agent
      .patch(editPath)
      .set(CSRF_HEADER, csrfToken)
      .send({ traits: [complete] })
      .expect(200)
    const published = await agent
      .post(`${editPath}/publish`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    expect(published.body.species).toMatchObject({ status: 'published', traits: [complete] })

    const invalidHeritage = { id: 'legacy', name: 'Legacy', options: [complete] }
    const rejected = await agent
      .patch(editPath)
      .set(CSRF_HEADER, csrfToken)
      .send({ heritage: invalidHeritage })
      .expect(400)
    expect(rejected.body.error.details.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'heritage.options.0.kind' })]),
    )
    const reread = await agent.get(speciesPath).expect(200)
    const species = reread.body.species.find(
      (record: { id: string }) => record.id === created.body.species.id,
    )
    expect(species).toMatchObject({
      updatedAt: published.body.species.updatedAt,
      status: 'published',
      traits: [complete],
    })
    expect(species).not.toHaveProperty('heritage')
  })

  it('rejects promote when a draft body is publish-incomplete', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/skill-proficiencies`)
      .set(CSRF_HEADER, csrfToken)
      .send({ slug: 'route-promote-skill', name: '', status: 'draft' })
      .expect(201)

    const entityId = createRes.body.skillProficiencies.id as string

    const promoteRes = await agent
      .post(`/api/campaigns/${campaignId}/content/skill-proficiencies/${entityId}/publish`)
      .set(CSRF_HEADER, csrfToken)
      .expect(400)

    expect(promoteRes.body.error.code).toBe('validation_error')
    expect(promoteRes.body.error.details?.issues?.length).toBeGreaterThan(0)
  })
})

describe('content write routes', () => {
  const minimalFeatInput = {
    slug: 'route-write-feat',
    name: 'Route Write Feat',
    category: 'origin' as const,
    repeatable: { allowed: false },
  }

  const minimalSkillInput = {
    slug: 'route-write-skill',
    name: 'Route Write Skill',
    ability: 'wis' as const,
    examples: ['Inspect a clue'],
  }

  it('creates homebrew content via POST', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const res = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalFeatInput)
      .expect(201)

    expect(res.body.feats.catalogLayer).toBe('homebrew')
    expect(res.body.feats.slug).toBe('route-write-feat')
  })

  it('patches a system record via PATCH and returns merged catalog row', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${alert.id}`)
      .set(CSRF_HEADER, csrfToken)
      .send(
        overlayUpdateFromBodies({
          participantId: 'feats',
          catalogSeed: alert,
          baseline: alert,
          draft: { ...alert, name: 'Route Patched Alert' },
          expectedOverlayVersion: alert.overlayVersion,
        }),
      )
      .expect(200)

    expect(patchRes.body.feats.catalogLayer).toBe('system')
    expect(patchRes.body.feats.name).toBe('Route Patched Alert')

    const reloadRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(reloadRes.body.feats.find((feat: { id: string }) => feat.id === alert.id)?.name).toBe(
      'Route Patched Alert',
    )
  })

  it('creates and updates homebrew skill proficiencies via POST and PATCH', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/skill-proficiencies`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSkillInput)
      .expect(201)

    const entityId = createRes.body.skillProficiencies.id as string
    expect(createRes.body.skillProficiencies.catalogLayer).toBe('homebrew')

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/skill-proficiencies/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .send({ name: 'Updated Route Write Skill' })
      .expect(200)

    expect(patchRes.body.skillProficiencies.name).toBe('Updated Route Write Skill')
  })

  const minimalSpellInput = {
    slug: 'route-write-spell',
    name: 'Route Write Spell',
    school: 'evocation',
    level: 0,
    classIds: ['wizard'],
    castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
    range: { kind: 'distance', value: { value: 60, unit: 'ft' } },
    duration: { kind: 'instantaneous' },
    components: { verbal: true, somatic: true },
  }

  it('creates homebrew spell with resolution, round-trips on reload, and clears via null', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalSpellInput, resolution: ELDRITCH_BLAST_RESOLUTION })
      .expect(201)

    const entityId = createRes.body.spells.id as string
    expect(createRes.body.spells.resolution).toEqual(ELDRITCH_BLAST_RESOLUTION)

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/spells/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .send({ resolution: CHILL_TOUCH_RESOLUTION })
      .expect(200)

    expect(patchRes.body.spells.resolution).toEqual(CHILL_TOUCH_RESOLUTION)

    const omitRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/spells/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .send({ name: 'Resolution Unchanged Spell' })
      .expect(200)

    expect(omitRes.body.spells.name).toBe('Resolution Unchanged Spell')
    expect(omitRes.body.spells.resolution).toEqual(CHILL_TOUCH_RESOLUTION)

    const reloadRes = await agent
      .get(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(
      reloadRes.body.spells.find((spell: { id: string }) => spell.id === entityId)?.resolution,
    ).toEqual(CHILL_TOUCH_RESOLUTION)

    const clearRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/spells/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .send({ resolution: null })
      .expect(200)

    expect(clearRes.body.spells.resolution).toBeUndefined()

    const reloadAfterClear = await agent
      .get(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(
      reloadAfterClear.body.spells.find((spell: { id: string }) => spell.id === entityId)
        ?.resolution,
    ).toBeUndefined()
  })

  it('replaces resolution on a system spell via overlay patch', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const eldritchBlast = listRes.body.spells.find(
      (spell: { slug: string }) => spell.slug === 'eldritch-blast',
    )
    expect(eldritchBlast?.resolution).toBeDefined()

    const patchedResolution = {
      ...eldritchBlast.resolution,
      effects: [
        {
          ...eldritchBlast.resolution.effects[0],
          roll: { dice: { count: 2, faces: 10 } },
        },
      ],
    }

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/spells/${eldritchBlast.id}`)
      .set(CSRF_HEADER, csrfToken)
      .send(
        overlayUpdateFromBodies({
          participantId: 'spells',
          catalogSeed: eldritchBlast,
          baseline: eldritchBlast,
          draft: { ...eldritchBlast, resolution: patchedResolution },
          expectedOverlayVersion: eldritchBlast.overlayVersion,
        }),
      )
      .expect(200)

    expect(patchRes.body.spells.resolution).toEqual(patchedResolution)

    const reloadRes = await agent
      .get(`/api/campaigns/${campaignId}/content/spells`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(
      reloadRes.body.spells.find((spell: { id: string }) => spell.id === eldritchBlast.id)
        ?.resolution,
    ).toEqual(patchedResolution)
  })
})

describe('content delete routes', () => {
  const minimalSpeciesInput = {
    slug: 'route-delete-folk',
    name: 'Route Delete Folk',
    creatureType: 'humanoid',
    sizes: ['medium'],
    movement: { walk: 30 },
    traits: [],
  }

  it('returns deletion availability for homebrew content', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/species`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSpeciesInput)
      .expect(201)

    const entityId = createRes.body.species.id as string

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/species/${entityId}/deletion-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.availability).toEqual({ status: 'allowed' })
  })

  it('deletes homebrew content and returns deleted result', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/species`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSpeciesInput)
      .expect(201)

    const entityId = createRes.body.species.id as string

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.result).toEqual({ status: 'deleted' })
  })

  it('returns blocked result shape on DELETE when usage exists', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/species`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalSpeciesInput)
      .expect(201)

    const entityId = createRes.body.species.id as string

    await agent
      .post(`/api/campaigns/${campaignId}/npcs`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        ...minimalNpcRequestInput,
        name: 'Blocking NPC',
        species: { id: entityId },
      })
      .expect(201)

    const res = await agent
      .delete(`/api/campaigns/${campaignId}/content/species/${entityId}`)
      .set(CSRF_HEADER, csrfToken)
      .expect(409)

    expect(res.body.result.status).toBe('blocked')
    expect(Array.isArray(res.body.result.blockers)).toBe(true)
  })
})

describe('content campaign access routes', () => {
  const minimalFeatInput = {
    slug: 'route-campaign-access-feat',
    name: 'Campaign Access Feat',
    category: 'origin' as const,
    repeatable: { allowed: false },
  }

  it('attaches default campaignAccess on list rows and supports create-then-patch sequencing', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send(minimalFeatInput)
      .expect(201)

    const entityId = createRes.body.feats.id as string

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: false, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)

    expect(patchRes.body.result.campaignAccess).toMatchObject({
      available: false,
      visibilityMode: 'dm_only',
      effectiveAudience: 'none',
    })

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(
      listRes.body.feats.find((feat: { id: string }) => feat.id === entityId)?.campaignAccess,
    ).toMatchObject({
      available: false,
      visibilityMode: 'dm_only',
      effectiveAudience: 'none',
    })
  })

  it('returns campaign-access-availability preflight for system content', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/feats/${alert.id}/campaign-access-availability`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.availability).toEqual({ status: 'allowed' })
  })

  it('returns batch campaign-access-availability in request order', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createFirst = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'batch-preflight-a', name: 'Batch Preflight A' })
      .expect(201)

    const createSecond = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'batch-preflight-b', name: 'Batch Preflight B' })
      .expect(201)

    const firstId = createFirst.body.feats.id as string
    const secondId = createSecond.body.feats.id as string

    const res = await agent
      .post(`/api/campaigns/${campaignId}/content/feats/campaign-access-availability/batch`)
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entityId: firstId }, { entityId: secondId }] })
      .expect(200)

    expect(res.body.targets).toHaveLength(2)
    expect(res.body.targets.map((target: { targetId: string }) => target.targetId)).toEqual([
      firstId,
      secondId,
    ])
    expect(res.body.targets[0]).toMatchObject({
      targetId: firstId,
      targetName: 'Batch Preflight A',
      availability: { status: 'allowed' },
    })
  })

  it('rejects duplicate entity IDs in campaign-access batch requests', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/content/feats/campaign-access-availability/batch`)
      .set(CSRF_HEADER, csrfToken)
      .send({ targets: [{ entityId: 'feat_1' }, { entityId: 'feat_1' }] })
      .expect(400)
  })

  it('rejects campaign-access batch requests above the target limit', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    await agent
      .post(`/api/campaigns/${campaignId}/content/feats/campaign-access-availability/batch`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        targets: Array.from({ length: ACTION_VALIDATE_BATCH_TARGET_LIMIT + 1 }, (_, index) => ({
          entityId: `feat_${index}`,
        })),
      })
      .expect(400)
  })

  it('requires owner/co-owner auth for campaign-access batch requests', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'batch-access-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'batch-access-member@example.com',
      campaignRole: 'pc',
    })

    await member.agent
      .post(`/api/campaigns/${campaignId}/content/feats/campaign-access-availability/batch`)
      .set(CSRF_HEADER, member.csrfToken)
      .send({ targets: [{ entityId: 'feat_1' }] })
      .expect(403)
  })

  it('returns mixed allowed and blocked batch availability with safe not_found failures', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const allowedRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'batch-allowed-feat', name: 'Batch Allowed Feat' })
      .expect(201)

    const blockedRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'batch-blocked-feat', name: 'Batch Blocked Feat' })
      .expect(201)

    const allowedId = allowedRes.body.feats.id as string
    const blockedId = blockedRes.body.feats.id as string

    await agent
      .post(`/api/campaigns/${campaignId}/npcs`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        ...minimalNpcRequestInput,
        name: 'Batch Blocker NPC',
        feats: [{ featId: blockedId }],
      })
      .expect(201)

    const res = await agent
      .post(`/api/campaigns/${campaignId}/content/feats/campaign-access-availability/batch`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        targets: [
          { entityId: allowedId },
          { entityId: blockedId },
          { entityId: 'missing-feat-id' },
        ],
      })
      .expect(200)

    expect(res.body.targets.map((target: { targetId: string }) => target.targetId)).toEqual([
      allowedId,
      blockedId,
      'missing-feat-id',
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
    expect(JSON.stringify(res.body.targets[2])).not.toMatch(/Error:|Exception/i)
  })

  it('returns normalized campaignAccess from PATCH for client baseline', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'normalized-access-feat', name: 'Normalized Access Feat' })
      .expect(201)

    const entityId = createRes.body.feats.id as string

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(200)

    expect(patchRes.body.result).toMatchObject({
      status: 'updated',
      campaignAccess: {
        available: false,
        visibilityMode: 'all_players',
        participantIds: [],
        effectiveAudience: 'none',
      },
    })
  })

  it('rejects specific_players patches without participants', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'specific-empty-feat', name: 'Specific Empty Feat' })
      .expect(201)

    const entityId = createRes.body.feats.id as string

    await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: true, visibilityMode: 'specific_players', participantIds: [] })
      .expect(400)
  })

  it('rejects unknown participant ids on specific_players patches', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'specific-unknown-feat', name: 'Specific Unknown Feat' })
      .expect(201)

    const entityId = createRes.body.feats.id as string

    await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: ['not-in-roster'],
      })
      .expect(400)
  })

  it('returns structured blockers when turning access off for referenced homebrew content', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'blocked-access-feat', name: 'Blocked Access Feat' })
      .expect(201)

    const entityId = createRes.body.feats.id as string

    await agent
      .post(`/api/campaigns/${campaignId}/npcs`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        ...minimalNpcRequestInput,
        name: 'Feat Holder',
        feats: [{ featId: entityId }],
      })
      .expect(201)

    const patchRes = await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(409)

    expect(patchRes.body.result.status).toBe('blocked')
    expect(Array.isArray(patchRes.body.result.blockers)).toBe(true)
  })

  it('rejects malformed campaign access payloads', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)

    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug: 'malformed-access-feat', name: 'Malformed Access Feat' })
      .expect(201)

    const entityId = createRes.body.feats.id as string

    await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${entityId}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: 'nope' })
      .expect(400)
  })
})

describe('content campaign access discovery enforcement', () => {
  const minimalFeatInput = {
    slug: 'discovery-feat',
    name: 'Discovery Feat',
    category: 'origin' as const,
    repeatable: { allowed: false },
  }

  async function createPublishedFeat(
    campaignId: string,
    agent: Agent,
    csrfToken: string,
    slug: string,
  ) {
    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug, name: `Feat ${slug}` })
      .expect(201)
    return createRes.body.feats.id as string
  }

  it('hides unavailable and dm_only content from non-manager members', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'discovery-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const unavailableId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'discovery-unavailable-feat',
    )
    const dmOnlyId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'discovery-dm-only-feat',
    )

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${unavailableId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(200)

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${dmOnlyId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'discovery-pc@example.com',
      campaignRole: 'pc',
    })
    const memberPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Discovery PC' },
      member.userId,
    )
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: memberPc.id,
    })

    const listRes = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)

    const listedIds = listRes.body.feats.map((feat: { id: string }) => feat.id)
    expect(listedIds).not.toContain(unavailableId)
    expect(listedIds).not.toContain(dmOnlyId)

    const ownerListRes = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)

    const ownerListedIds = ownerListRes.body.feats.map((feat: { id: string }) => feat.id)
    expect(ownerListedIds).toContain(unavailableId)
    expect(ownerListedIds).toContain(dmOnlyId)
  })

  it('defensively hides specific_players content unless the viewer PC is granted', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'discovery-specific-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const restrictedId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'discovery-specific-feat',
    )

    const grantedMember = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'discovery-granted@example.com',
      campaignRole: 'pc',
    })
    const deniedMember = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'discovery-denied@example.com',
      campaignRole: 'pc',
    })

    const grantedPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Granted PC' },
      grantedMember.userId,
    )
    const deniedPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Denied PC' },
      deniedMember.userId,
    )

    await setMembershipControlledPcs({
      campaignId,
      userId: grantedMember.userId,
      controlledCharacterId: grantedPc.id,
    })
    await setMembershipControlledPcs({
      campaignId,
      userId: deniedMember.userId,
      controlledCharacterId: deniedPc.id,
    })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${restrictedId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [grantedPc.id],
      })
      .expect(200)

    const grantedList = await grantedMember.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, grantedMember.csrfToken)
      .expect(200)
    expect(grantedList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      true,
    )

    const deniedList = await deniedMember.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, deniedMember.csrfToken)
      .expect(200)
    expect(deniedList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      false,
    )
  })

  it('scopes specific_players discovery to playActorCharacterId for dual-controlled PCs', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'discovery-play-actor-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const restrictedId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'discovery-play-actor-feat',
    )

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'discovery-play-actor-member@example.com',
      campaignRole: 'pc',
    })

    const pcA = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC A' }, member.userId)
    const pcB = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC B' }, member.userId)

    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pcA.id,
    })
    await seedCharacterParticipation({ campaignId, characterId: pcB.id })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${restrictedId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [pcA.id],
      })
      .expect(200)

    const unionList = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(unionList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(true)

    const scopedToA = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats?playActorCharacterId=${pcA.id}`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(scopedToA.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(true)

    const scopedToB = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats?playActorCharacterId=${pcB.id}`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(scopedToB.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      false,
    )
  })

  it('hides restricted content from observers', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'discovery-observer-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const dmOnlyId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'discovery-observer-feat',
    )

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${dmOnlyId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)

    const observer = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'discovery-observer@example.com',
      campaignRole: 'observer',
    })

    const listRes = await observer.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, observer.csrfToken)
      .expect(200)

    expect(listRes.body.feats.some((feat: { id: string }) => feat.id === dmOnlyId)).toBe(false)
  })
})

describe('content play-catalog enforcement', () => {
  const minimalFeatInput = {
    slug: 'play-catalog-feat',
    name: 'Play Catalog Feat',
    category: 'origin' as const,
    repeatable: { allowed: false },
  }

  async function createPublishedFeat(
    campaignId: string,
    agent: Agent,
    csrfToken: string,
    slug: string,
  ) {
    const createRes = await agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .send({ ...minimalFeatInput, slug, name: `Feat ${slug}` })
      .expect(201)
    return createRes.body.feats.id as string
  }

  const playCatalogScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_PLAY_SCOPE}`

  it('requires a play actor on play-catalog requests', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-missing-actor@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats?${playCatalogScope}`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(400)
  })

  it('rejects malformed play actor params on play-catalog requests', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-malformed-actor@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    await owner.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_KIND_QUERY}=invalid`,
      )
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(400)

    await owner.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY}=`,
      )
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(400)
  })

  it('filters play-catalog content for new_pc without sibling specific_players grants', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-new-pc-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const restrictedId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'play-catalog-restricted-feat',
    )

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'play-catalog-new-pc-member@example.com',
      campaignRole: 'pc',
    })
    const pcA = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC A' }, member.userId)
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pcA.id,
    })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${restrictedId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [pcA.id],
      })
      .expect(200)

    const managerList = await owner.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_KIND_QUERY}=new_pc`,
      )
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)
    expect(managerList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      false,
    )

    const memberList = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_KIND_QUERY}=new_pc`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(memberList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      false,
    )
  })

  it('includes dm_only content for npc play actor and excludes specific_players-only content', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-npc-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const dmOnlyId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'play-catalog-dm-only-feat',
    )
    const restrictedId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'play-catalog-npc-restricted-feat',
    )

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'play-catalog-npc-member@example.com',
      campaignRole: 'pc',
    })
    const pcA = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC A' }, member.userId)
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pcA.id,
    })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${dmOnlyId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)
    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${restrictedId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [pcA.id],
      })
      .expect(200)

    const listRes = await owner.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_KIND_QUERY}=npc`,
      )
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)

    expect(listRes.body.feats.some((feat: { id: string }) => feat.id === dmOnlyId)).toBe(true)
    expect(listRes.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(false)
  })

  it('scopes play-catalog PC actors to authorized specific_players grants', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-pc-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const restrictedId = await createPublishedFeat(
      campaignId,
      owner.agent,
      owner.csrfToken,
      'play-catalog-pc-restricted-feat',
    )

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'play-catalog-pc-member@example.com',
      campaignRole: 'pc',
    })
    const pcA = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC A' }, member.userId)
    const pcB = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC B' }, member.userId)
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pcA.id,
    })
    await seedCharacterParticipation({ campaignId, characterId: pcB.id })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${restrictedId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [pcA.id],
      })
      .expect(200)

    const grantedList = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY}=${pcA.id}`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(grantedList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      true,
    )

    const deniedList = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY}=${pcB.id}`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(deniedList.body.feats.some((feat: { id: string }) => feat.id === restrictedId)).toBe(
      false,
    )
  })

  it('rejects unauthorized play-catalog PC actor character ids', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-unauthorized-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'play-catalog-unauthorized-member@example.com',
      campaignRole: 'pc',
    })
    const pcA = await createPcRecord({ ...minimalStandalonePcInput, name: 'PC A' }, member.userId)
    const outsiderPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Outsider PC' },
      member.userId,
    )
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pcA.id,
    })

    await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY}=${outsiderPc.id}`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(403)
  })
})

describe('content reference-catalog scope', () => {
  const referenceScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_REFERENCE_SCOPE}`

  it('shows visibility-limited rows to a GM and hides them from a player without a play actor', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'reference-catalog-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)

    const draftRes = await owner.agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        slug: 'reference-draft-feat',
        name: 'Reference Draft Feat',
        category: 'origin',
        repeatable: { allowed: false },
        status: 'draft',
      })
      .expect(201)
    const draftId = draftRes.body.feats.id as string

    const dmOnlyRes = await owner.agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        slug: 'reference-dm-only-feat',
        name: 'Reference DM Only Feat',
        category: 'origin',
        repeatable: { allowed: false },
      })
      .expect(201)
    const dmOnlyId = dmOnlyRes.body.feats.id as string

    const unavailableRes = await owner.agent
      .post(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        slug: 'reference-unavailable-feat',
        name: 'Reference Unavailable Feat',
        category: 'origin',
        repeatable: { allowed: false },
      })
      .expect(201)
    const unavailableId = unavailableRes.body.feats.id as string

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${dmOnlyId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)
    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${unavailableId}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(200)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'reference-catalog-player@example.com',
      campaignRole: 'pc',
    })

    const managerList = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats?${referenceScope}`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)
    const managerIds = managerList.body.feats.map((feat: { id: string }) => feat.id)
    expect(managerIds).toEqual(expect.arrayContaining([draftId, dmOnlyId, unavailableId]))

    const playerList = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats?${referenceScope}`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    const playerIds = playerList.body.feats.map((feat: { id: string }) => feat.id)
    expect(playerIds).not.toContain(draftId)
    expect(playerIds).not.toContain(dmOnlyId)
    expect(playerIds).toContain(unavailableId)
  })
})

describe('content list routes — overlay visibility', () => {
  it('hides overlayFailures from players when visibility is dm_only but owners still discover them', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'overlay-visibility-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const feats = loadSeedFeats('srd-cc-5.2.1')
    const broken = feats.find((row) => row.slug === 'alert')
    expect(broken).toBeDefined()
    if (!broken) throw new Error('seed feat missing')

    await FeatPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${broken.id}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'dm_only', participantIds: [] })
      .expect(200)

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'overlay-visibility-pc@example.com',
      campaignRole: 'pc',
    })

    const memberList = await member.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)

    expect(memberList.body.overlayFailures ?? []).toEqual([])

    const ownerList = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)

    expect(ownerList.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: broken.id, code: 'unsupported_overlay_version' }),
    ])
  })

  it('keeps overlayFailures visible to owners when campaign availability is off', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const feats = loadSeedFeats('srd-cc-5.2.1')
    const [broken] = feats.slice(2, 3)
    expect(broken).toBeDefined()
    if (!broken) throw new Error('seed feat missing')

    await agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${broken.id}/campaign-access`)
      .set(CSRF_HEADER, csrfToken)
      .send({ available: false, visibilityMode: 'all_players', participantIds: [] })
      .expect(200)

    await FeatPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: broken.id, code: 'unsupported_overlay_version' }),
    ])
  })

  it('scopes specific_players overlay failure visibility to granted play actors', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'overlay-specific-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const feats = loadSeedFeats('srd-cc-5.2.1')
    const broken = feats.find((row) => row.slug === 'alert')
    expect(broken).toBeDefined()
    if (!broken) throw new Error('seed feat missing')

    await FeatPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })

    const grantedMember = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'overlay-granted@example.com',
      campaignRole: 'pc',
    })
    const deniedMember = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'overlay-denied@example.com',
      campaignRole: 'pc',
    })
    const grantedPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Granted PC' },
      grantedMember.userId,
    )
    const deniedPc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Denied PC' },
      deniedMember.userId,
    )
    await setMembershipControlledPcs({
      campaignId,
      userId: grantedMember.userId,
      controlledCharacterId: grantedPc.id,
    })
    await setMembershipControlledPcs({
      campaignId,
      userId: deniedMember.userId,
      controlledCharacterId: deniedPc.id,
    })

    await owner.agent
      .patch(`/api/campaigns/${campaignId}/content/feats/${broken.id}/campaign-access`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        available: true,
        visibilityMode: 'specific_players',
        participantIds: [grantedPc.id],
      })
      .expect(200)

    const grantedList = await grantedMember.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, grantedMember.csrfToken)
      .expect(200)
    expect(grantedList.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: broken.id }),
    ])

    const deniedList = await deniedMember.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, deniedMember.csrfToken)
      .expect(200)
    expect(deniedList.body.overlayFailures ?? []).toEqual([])
    expect(JSON.stringify(deniedList.body)).not.toContain(broken.slug)
    expect(JSON.stringify(deniedList.body)).not.toContain(broken.name)

    const ownerList = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)
    expect(ownerList.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: broken.id }),
    ])
  })
})

describe('content list routes — nested subclass scopes', () => {
  const referenceScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_REFERENCE_SCOPE}`
  const playCatalogScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_PLAY_SCOPE}`

  it('scopes subclass discovery, reference, and play responses to the parent class', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'subclass-scope-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const subclasses = loadSeedSubclasses('srd-cc-5.2.1')
    const champion = subclasses.find((row) => row.slug === 'champion')
    const evocation = subclasses.find((row) => row.slug === 'school-of-evocation')
    expect(champion).toBeDefined()
    expect(evocation).toBeDefined()
    if (!champion || !evocation) throw new Error('seed subclasses missing')

    const healthy = await owner.agent
      .post(`/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses`)
      .set(CSRF_HEADER, owner.csrfToken)
      .send({
        slug: 'fighter-subclass-wire',
        name: 'Fighter Wire',
        classId: champion.classId,
        tagline: 'Visible sibling',
        features: [{ kind: 'custom', id: 'feature-1', name: 'Feature', level: 3 }],
      })
      .expect(201)
    const healthyId = healthy.body.subclasses.id as string

    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      patch: { name: 'Unversioned overlay' },
    })
    await SubclassPatchModel.create({
      campaignId,
      targetId: evocation.id,
      patch: { name: 'Unversioned overlay' },
    })

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'subclass-scope-player@example.com',
      campaignRole: 'pc',
    })

    const ownerDiscovery = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)
    expect(ownerDiscovery.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: champion.id }),
    ])
    expect(
      ownerDiscovery.body.overlayFailures.map((entry: { targetId: string }) => entry.targetId),
    ).not.toContain(evocation.id)
    expect(ownerDiscovery.body.subclasses.map((row: { id: string }) => row.id)).toContain(healthyId)

    const playerDiscovery = await member.agent
      .get(`/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses`)
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(playerDiscovery.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: champion.id }),
    ])

    const playerReference = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses?${referenceScope}`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(playerReference.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: champion.id }),
    ])
    expect(playerReference.body.subclasses.map((row: { id: string }) => row.id)).toContain(
      healthyId,
    )

    const playList = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses?${playCatalogScope}&${CONTENT_PLAY_ACTOR_KIND_QUERY}=new_pc`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)
    expect(playList.body.overlayFailures ?? []).toEqual([])
    expect(playList.body.subclasses.map((row: { id: string }) => row.id)).toContain(healthyId)
  })

  it('returns not_found when patching campaign access for an unresolved subclass target', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'subclass-access-overlay-owner@example.com',
      password: 'supersecret',
      displayName: 'Owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) throw new Error('seed subclass missing')

    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      patch: { name: 'Unversioned overlay' },
    })

    await owner.agent
      .patch(
        `/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses/${champion.id}/campaign-access`,
      )
      .set(CSRF_HEADER, owner.csrfToken)
      .send({ available: true, visibilityMode: 'all_players', participantIds: [] })
      .expect(404)
  })
})

describe('content list routes — overlay wire', () => {
  it('returns overlayFailures on feat list wire while healthy feats stay in feats[]', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const feats = loadSeedFeats('srd-cc-5.2.1')
    const [broken, healthy] = feats.slice(0, 2)
    expect(broken).toBeDefined()
    expect(healthy).toBeDefined()
    if (!broken || !healthy) throw new Error('seed feats missing')

    await FeatPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })
    await FeatPatchModel.create({
      campaignId,
      targetId: healthy.id,
      patch: { version: 1, revision: 0, set: { name: 'Healthy Feat Wire' } },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.overlayFailures).toEqual([
      expect.objectContaining({
        targetId: broken.id,
        code: 'unsupported_overlay_version',
        name: broken.name,
        slug: broken.slug,
      }),
    ])
    const ids = res.body.feats.map((feat: { id: string }) => feat.id)
    expect(ids).toContain(healthy.id)
    expect(ids).not.toContain(broken.id)
    expect(res.body.usageSummaryLabels).toBeDefined()
  })

  it('returns overlayFailures on the classes list while a healthy class stays in classes[]', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const classes = loadSeedClasses('srd-cc-5.2.1')
    const broken = classes.find((row) => row.slug === 'fighter')
    const healthy = classes.find((row) => row.slug === 'wizard')
    expect(broken).toBeDefined()
    expect(healthy).toBeDefined()
    if (!broken || !healthy) throw new Error('seed classes missing')

    await ClassPatchModel.create({
      campaignId,
      targetId: broken.id,
      patch: { name: 'Unversioned overlay' },
    })
    await ClassPatchModel.create({
      campaignId,
      targetId: healthy.id,
      patch: { version: 1, revision: 0, set: { name: 'Healthy Wizard Wire' } },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/classes`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.overlayFailures).toEqual([
      expect.objectContaining({
        targetId: broken.id,
        code: 'unsupported_overlay_version',
        name: broken.name,
        slug: broken.slug,
      }),
    ])
    const ids = res.body.classes.map((row: { id: string }) => row.id)
    expect(ids).toContain(healthy.id)
    expect(ids).not.toContain(broken.id)
    expect(res.body.classes.find((row: { id: string }) => row.id === healthy.id)?.name).toBe(
      'Healthy Wizard Wire',
    )
    expect(res.body.usageSummaryLabels).toBeDefined()
  })

  it('returns overlayFailures for a broken system subclass and keeps a healthy sibling on the same class list', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const champion = loadSeedSubclasses('srd-cc-5.2.1').find((row) => row.slug === 'champion')
    expect(champion).toBeDefined()
    if (!champion) throw new Error('seed subclass missing')

    const created = await agent
      .post(`/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .send({
        slug: 'healthy-fighter-sibling',
        name: 'Healthy Fighter Sibling',
        classId: champion.classId,
        tagline: 'A resolved sibling',
        features: [{ kind: 'custom', id: 'feature-1', name: 'Test Feature', level: 3 }],
      })
      .expect(201)
    const healthyId = created.body.subclasses.id as string

    const evocation = loadSeedSubclasses('srd-cc-5.2.1').find(
      (row) => row.slug === 'school-of-evocation',
    )
    expect(evocation).toBeDefined()
    if (!evocation) throw new Error('seed subclass missing')

    await SubclassPatchModel.create({
      campaignId,
      targetId: champion.id,
      patch: { name: 'Unversioned overlay' },
    })
    await SubclassPatchModel.create({
      campaignId,
      targetId: evocation.id,
      patch: { name: 'Unversioned overlay' },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/classes/${champion.classId}/subclasses`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    expect(res.body.overlayFailures).toEqual([
      expect.objectContaining({ targetId: champion.id, code: 'unsupported_overlay_version' }),
    ])
    const ids = res.body.subclasses.map((row: { id: string }) => row.id)
    expect(ids).toContain(healthyId)
    expect(res.body.subclasses.find((row: { id: string }) => row.id === healthyId)?.name).toBe(
      'Healthy Fighter Sibling',
    )
    expect(ids).not.toContain(champion.id)
    expect(
      res.body.overlayFailures.map((failure: { targetId: string }) => failure.targetId),
    ).toEqual([champion.id])

    const classesList = await agent
      .get(`/api/campaigns/${campaignId}/content/classes`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const fighter = classesList.body.classes.find(
      (row: { id: string }) => row.id === champion.classId,
    )
    expect(fighter?.unresolvedSubclassOverlayCount).toBe(1)
    expect(
      (fighter?.subclasses ?? []).map((subclass: { id: string }) => subclass.id),
    ).not.toContain(champion.id)
  })

  it('serializes overlayReadDiagnostics on monster list wire', async () => {
    const { agent, csrfToken } = await registerAndLogin()
    const campaignId = await createTestCampaign(agent, csrfToken)
    const swarmId = 'srd-cc-5.2.1:swarm-of-insects'

    await MonsterPatchModel.create({
      campaignId,
      targetId: swarmId,
      patch: {
        version: 1,
        revision: 0,
        collections: {
          traits: {
            kind: 'identity',
            overrides: [{ origin: 'seed', id: 'orphan-trait-id', set: { name: 'Gone' } }],
            additions: [],
            removedIds: [],
          },
        },
      },
    })

    const res = await agent
      .get(`/api/campaigns/${campaignId}/content/monsters`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)

    const swarm = res.body.monsters.find((row: { id: string }) => row.id === swarmId)
    expect(swarm?.overlayReadDiagnostics?.orphanedSeedOverrides).toEqual(['orphan-trait-id'])
  })
})
