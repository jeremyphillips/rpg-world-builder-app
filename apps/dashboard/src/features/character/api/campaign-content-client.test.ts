import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  campaignBuildContextQueryKey,
  fetchCampaignBuilderCatalog,
} from './campaign-content-client'

vi.mock('@/lib/api-client', () => ({
  request: vi.fn(),
}))

vi.mock('./ruleset-content-client', () => ({
  listRulesetLanguages: vi.fn(async () => [{ id: 'common', label: 'Common' }]),
}))

import { request } from '@/lib/api-client'

const mockRequest = vi.mocked(request)

describe('fetchCampaignBuilderCatalog', () => {
  beforeEach(() => {
    mockRequest.mockReset()
  })

  it('aggregates nested per-class subclass lists into one catalog collection', async () => {
    const champion = {
      id: 'srd-cc-5.2.1:champion',
      classId: 'srd-cc-5.2.1:fighter',
      name: 'Champion',
      tagline: 'Pursue Physical Excellence in Combat',
    }
    const evoker = {
      id: 'srd-cc-5.2.1:evoker',
      classId: 'srd-cc-5.2.1:wizard',
      name: 'Evoker',
      tagline: 'Create explosions of elemental energy',
    }

    mockRequest.mockImplementation(async (path) => {
      const route = String(path)
      if (route.includes('/content/classes/srd-cc-5.2.1:fighter/subclasses')) {
        return { subclasses: [champion] }
      }
      if (route.includes('/content/classes/srd-cc-5.2.1:wizard/subclasses')) {
        return { subclasses: [evoker] }
      }
      if (route.includes('/content/species')) return { species: [] }
      if (route.includes('/content/spells')) return { spells: [] }
      if (route.includes('/content/equipment')) return { equipment: [] }
      if (route.includes('/content/skill-proficiencies')) return { skillProficiencies: [] }
      if (route.includes('/content/organizations')) return { organizations: [] }
      if (route.includes('/content/feats')) return { feats: [] }
      if (route.includes('/content/classes') && !route.includes('/subclasses')) {
        return {
          classes: [
            { id: 'srd-cc-5.2.1:fighter', name: 'Fighter' },
            { id: 'srd-cc-5.2.1:wizard', name: 'Wizard' },
          ],
        }
      }
      throw new Error(`unexpected request: ${route}`)
    })

    const catalog = await fetchCampaignBuilderCatalog('camp-1', 'srd-cc-5.2.1', {
      scope: 'play',
      playActor: { kind: 'new_pc' },
    })

    expect(catalog.subclasses).toEqual([champion, evoker])
    expect(mockRequest).toHaveBeenCalledWith(
      expect.stringContaining('/content/classes/srd-cc-5.2.1:fighter/subclasses'),
      undefined,
      expect.any(String),
    )
    expect(mockRequest).toHaveBeenCalledWith(
      expect.stringContaining('/content/classes/srd-cc-5.2.1:wizard/subclasses'),
      undefined,
      expect.any(String),
    )
  })

  it('returns successful subclass rows and parent failure metadata when one class list fails', async () => {
    mockRequest.mockImplementation(async (path) => {
      const route = String(path)
      if (route.includes('/content/classes/srd-cc-5.2.1:fighter/subclasses')) {
        throw new Error('network failure')
      }
      if (route.includes('/content/classes/srd-cc-5.2.1:wizard/subclasses')) {
        return {
          subclasses: [
            {
              id: 'srd-cc-5.2.1:evoker',
              classId: 'srd-cc-5.2.1:wizard',
              name: 'Evoker',
              tagline: 'Create explosions of elemental energy',
            },
          ],
        }
      }
      if (route.includes('/content/species')) return { species: [] }
      if (route.includes('/content/spells')) return { spells: [] }
      if (route.includes('/content/equipment')) return { equipment: [] }
      if (route.includes('/content/skill-proficiencies')) return { skillProficiencies: [] }
      if (route.includes('/content/organizations')) return { organizations: [] }
      if (route.includes('/content/feats')) return { feats: [] }
      if (route.includes('/content/classes') && !route.includes('/subclasses')) {
        return {
          classes: [
            { id: 'srd-cc-5.2.1:fighter', name: 'Fighter' },
            { id: 'srd-cc-5.2.1:wizard', name: 'Wizard' },
          ],
        }
      }
      throw new Error(`unexpected request: ${route}`)
    })

    const catalog = await fetchCampaignBuilderCatalog('camp-1', 'srd-cc-5.2.1', {
      scope: 'play',
      playActor: { kind: 'new_pc' },
    })

    expect(catalog.subclasses).toEqual([
      {
        id: 'srd-cc-5.2.1:evoker',
        classId: 'srd-cc-5.2.1:wizard',
        name: 'Evoker',
        tagline: 'Create explosions of elemental energy',
      },
    ])
    expect(catalog.subclassListLoadFailedClassIds).toEqual(['srd-cc-5.2.1:fighter'])
  })
})

describe('campaignBuildContextQueryKey', () => {
  it('isolates cache keys by scope, play actor kind, and character id', () => {
    expect(
      campaignBuildContextQueryKey('camp-1', { scope: 'play', playActor: { kind: 'new_pc' } }),
    ).toEqual(['campaigns', 'camp-1', 'character-builder-context', 'play', 'new_pc'])
    expect(
      campaignBuildContextQueryKey('camp-1', { scope: 'play', playActor: { kind: 'npc' } }),
    ).toEqual(['campaigns', 'camp-1', 'character-builder-context', 'play', 'npc'])
    expect(
      campaignBuildContextQueryKey('camp-1', {
        scope: 'play',
        playActor: { kind: 'pc', characterId: 'pc-a' },
      }),
    ).toEqual(['campaigns', 'camp-1', 'character-builder-context', 'play', 'pc-a'])
    expect(campaignBuildContextQueryKey('camp-1', { scope: 'reference' })).toEqual([
      'campaigns',
      'camp-1',
      'character-builder-context',
      'reference',
    ])
  })
})
