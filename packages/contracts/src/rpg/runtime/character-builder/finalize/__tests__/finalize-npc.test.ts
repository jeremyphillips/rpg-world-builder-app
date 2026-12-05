import { describe, expect, it } from 'vitest'

import { createNpcRequestInputSchema } from '../../../character/input/create-npc-input'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { finalizeNpcCharacterBuild } from '../finalize-npc'
import type { CampaignNpcBuildContext } from '../../context'
import {
  builderTestContext,
  createCharacterBuildContext,
} from '../../__tests__/fixtures/test-fixtures'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../primitives/proficiency/character-creation-proficiency-rules'

function makeClassedNpcDraft() {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: { name: 'Test Character', alignment: 'ng' as const, gender: 'male' as const },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    abilities: {
      method: 'standard-array' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    choiceSelections: {
      'class:srd-cc-5.2.1:fighter:class-skills': [
        'srd-cc-5.2.1:athletics',
        'srd-cc-5.2.1:acrobatics',
      ],
      [`ruleset:srd-cc-5.2.1:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
    },
  }
}

describe('finalizeNpcCharacterBuild', () => {
  it('returns a CreateNpcRequestInput without ownership fields', () => {
    const input = finalizeNpcCharacterBuild(makeClassedNpcDraft(), builderTestContext)

    expect(input).toMatchObject({
      name: 'Test Character',
      rulesetId: 'srd-cc-5.2.1' as const,
    })
    expect(input).not.toHaveProperty('characterType')
    expect(input).not.toHaveProperty('campaignId')
  })

  it('copies organization relationship edges to the NPC request', () => {
    const organization = {
      id: 'organization-lantern-guild',
      slug: 'lantern-guild',
      rulesetId: 'srd-cc-5.2.1' as const,
      catalogLayer: 'homebrew' as const,
      status: 'published' as const,
      campaignId: 'campaign-1',
      createdAt: '2026-07-28T12:00:00.000Z',
      updatedAt: '2026-07-28T12:00:00.000Z',
      name: 'Lantern Guild',
      organizationDomain: 'occupational' as const,
      functions: [],
      practices: [],
      members: {
        classAffinityIds: [],
        speciesAffinityIds: [],
        titles: [{ id: 'omt_member', label: 'Member', priority: 10 as const }],
      },
      connections: { locations: [] },
    }
    const draft = {
      ...makeClassedNpcDraft(),
      relationshipEdges: [
        {
          id: 'edge-lantern-guild',
          kind: 'organizationMembership' as const,
          characterId: '__new_character__',
          organizationId: organization.id,
        },
      ],
    }
    const campaignNpcContext = {
      ...createCharacterBuildContext({
        characterKind: 'npc',
        rulesScope: { type: 'campaign', campaignId: 'campaign-1', rulesetId: 'srd-cc-5.2.1' },
        catalog: { ...builderTestContext.catalog, organizations: [organization] },
      }),
      characterKind: 'npc',

      rulesScope: { type: 'campaign', campaignId: 'campaign-1', rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: 'campaign-1' },
      acquisition: { kind: 'campaign_npc', campaignId: 'campaign-1' },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext

    const input = finalizeNpcCharacterBuild(draft, campaignNpcContext)

    expect(input.relationshipEdges).toEqual([
      {
        id: 'edge-lantern-guild',
        kind: 'organizationMembership',
        characterId: '__new_character__',
        organizationId: organization.id,
      },
    ])
  })

  it('finalizes a classless level 0 NPC with empty classes and level-zero wealth', () => {
    const npcContext = createCharacterBuildContext({
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: 'campaign-1', rulesetId: 'srd-cc-5.2.1' },
      characterCreationRules: {
        ...builderTestContext.characterCreationRules,
        levelZeroNpcs: {
          ...builderTestContext.characterCreationRules.levelZeroNpcs,
          enabled: true,
          baseHitDie: 6,
          standardArray: [12, 11, 10, 9, 8, 7],
          wealthTiers: {
            poor: { gp: 1 },
            modest: { gp: 10 },
            comfortable: { gp: 50 },
            wealthy: { gp: 200 },
          },
        },
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Commoner', alignment: 'n' as const, gender: 'female' as const },
      species: { speciesId: 'srd-cc-5.2.1:dwarf' },
      class: { level: 0 as const },
      abilities: {
        method: 'standard-array' as const,
        scores: { str: 12, dex: 11, con: 10, int: 9, wis: 8, cha: 7 },
      },
      choiceSelections: {
        [`ruleset:srd-cc-5.2.1:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
      },
    }

    const input = finalizeNpcCharacterBuild(draft, npcContext)

    expect(createNpcRequestInputSchema.safeParse(input).success).toBe(true)
    expect(input.classes).toEqual([])
    expect(input.wealth).toEqual({ cp: 0, sp: 0, gp: 10, pp: 0 })
    expect(input.hitPoints).toEqual({ base: 6, current: 6, temporary: 0 })
  })
})
