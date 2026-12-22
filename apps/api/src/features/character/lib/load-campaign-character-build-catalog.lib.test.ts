import { describe, expect, it, vi, beforeEach } from 'vitest'

import { DEFAULT_CONTENT_CAMPAIGN_ACCESS, type ClassListItem } from '@rpg/contracts'

import {
  resolveCatalogForCampaign,
  resolveClassesListForCampaign,
  resolveContentListForCampaign,
} from '../../content'
import { loadCampaignCharacterBuildCatalog } from './load-campaign-character-build-catalog.lib'

vi.mock('../../content/classes/derive-classes-catalog', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    resolveClassesListForCampaign: vi.fn(),
  }
})
vi.mock('../../content/content.service', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    resolveContentListForCampaign: vi.fn(),
    resolveCatalogForCampaign: vi.fn(),
  }
})
vi.mock('../../ruleset', () => ({
  listRulesetLanguageOptions: vi.fn(() => [{ id: 'common', label: 'Common' }]),
}))
vi.mock('../../content/lib/content-campaign-access.service', async () => {
  const { DEFAULT_CONTENT_CAMPAIGN_ACCESS: defaultAccess } = await import('@rpg/contracts')
  return {
    attachCampaignAccessForTargetType: vi.fn(
      async <T extends Record<string, unknown>>(_campaignId: string, _type: string, items: T[]) =>
        items.map((item) => ({
          ...item,
          campaignAccess: defaultAccess,
        })),
    ),
  }
})
vi.mock('../../content/lib/apply-catalog-list-filter', () => ({
  applyCatalogListFilter: vi.fn((items) => items),
}))
vi.mock('../../content/lib/project-content-read-model', () => ({
  projectContentReadModel: vi.fn((row) => row),
}))

const fighterClass = {
  id: 'srd-cc-5.2.1:fighter',
  slug: 'fighter',
  name: 'Fighter',
} as const

const championSubclass = {
  id: 'srd-cc-5.2.1:champion',
  classId: fighterClass.id,
  slug: 'champion',
  name: 'Champion',
  tagline: 'Pursue Physical Excellence in Combat',
} as const

const vanguardSubclass = {
  id: 'camp:hb:vanguard',
  classId: fighterClass.id,
  slug: 'vanguard',
  name: 'Vanguard',
  tagline: 'Protect the front line',
} as const

const resolvedChampionSubclass = {
  ...championSubclass,
  campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
}
const resolvedVanguardSubclass = {
  ...vanguardSubclass,
  campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
}

const playerMembership = { campaignRole: 'pc', pcCharacterIds: [] as string[] }

describe('loadCampaignCharacterBuildCatalog', () => {
  beforeEach(() => {
    vi.mocked(resolveClassesListForCampaign).mockResolvedValue({
      items: [fighterClass],
    } as never)
    vi.mocked(resolveContentListForCampaign).mockResolvedValue({
      items: [championSubclass, vanguardSubclass],
      overlayFailures: [],
    } as never)
    vi.mocked(resolveCatalogForCampaign).mockResolvedValue([])
  })

  it('does not leak another campaign subclass row when the same id is loaded per campaign', async () => {
    const sharedId = championSubclass.id
    const campaignAChampion = { ...championSubclass, name: 'Champion (Campaign A)' }
    const campaignBChampion = { ...championSubclass, name: 'Champion (Campaign B)' }

    vi.mocked(resolveContentListForCampaign).mockImplementation(async (_config, campaignId) => {
      if (campaignId === 'camp_a') {
        return { items: [campaignAChampion], overlayFailures: [] } as never
      }
      return { items: [campaignBChampion, vanguardSubclass], overlayFailures: [] } as never
    })

    const baseInput = {
      rulesetId: 'srd-cc-5.2.1' as const,
      membership: playerMembership,
      playActor: { kind: 'new_pc' as const },
    }

    const catalogA = await loadCampaignCharacterBuildCatalog({
      campaignId: 'camp_a',
      ...baseInput,
    })
    const catalogB = await loadCampaignCharacterBuildCatalog({
      campaignId: 'camp_b',
      ...baseInput,
    })

    expect(catalogA.subclasses!.find((row) => row.id === sharedId)?.name).toBe(
      'Champion (Campaign A)',
    )
    expect(catalogB.subclasses!.find((row) => row.id === sharedId)?.name).toBe(
      'Champion (Campaign B)',
    )
  })

  it('returns full subclass rows for the builder while class list summaries stay id and name', async () => {
    const catalog = await loadCampaignCharacterBuildCatalog({
      campaignId: 'camp_1',
      rulesetId: 'srd-cc-5.2.1',
      membership: playerMembership,
      playActor: { kind: 'new_pc' },
    })

    expect(catalog.subclasses).toEqual([resolvedChampionSubclass, resolvedVanguardSubclass])
    expect(
      catalog.subclasses!.every((row) => 'tagline' in row && (row.tagline?.length ?? 0) > 0),
    ).toBe(true)
    expect(catalog.classes).toHaveLength(1)
    expect((catalog.classes[0] as ClassListItem).subclasses).toEqual([
      { id: championSubclass.id, name: championSubclass.name },
      { id: vanguardSubclass.id, name: vanguardSubclass.name },
    ])
  })
})
