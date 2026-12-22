import { describe, expect, it } from 'vitest'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
  makeCampaignNpcListItem,
} from '@/features/character'

import { buildLocationConnectedPartyCharactersById } from './location-connected-party-character-options.lib'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)

describe('buildLocationConnectedPartyCharactersById', () => {
  it('threads classIds and speciesId from campaign PCs and NPC class rows', () => {
    const byId = buildLocationConnectedPartyCharactersById(
      [
        {
          character: {
            id: 'char-1',
            name: 'Verna',
            summary: 'Dwarf · Level 1 Fighter',
            classIds: ['srd-cc-5.2.1:fighter'],
            speciesId: 'srd-cc-5.2.1:dwarf',
            campaign: { id: 'camp-1', name: 'Test Campaign' },
          },
        },
      ],
      [
        {
          character: {
            id: 'npc-1',
            name: 'Circle Envoy',
            vital: { status: 'alive' },
            species: { id: 'srd-cc-5.2.1:human' },
            classes: [
              { classId: 'srd-cc-5.2.1:rogue', level: 3 },
              { classId: 'srd-cc-5.2.1:fighter', level: 1 },
            ],
          },
        },
      ],
      null,
    )

    expect(byId.get('char-1')).toMatchObject({
      classIds: ['srd-cc-5.2.1:fighter'],
      speciesId: 'srd-cc-5.2.1:dwarf',
    })
    expect(byId.get('npc-1')).toMatchObject({
      classIds: ['srd-cc-5.2.1:rogue', 'srd-cc-5.2.1:fighter'],
      speciesId: 'srd-cc-5.2.1:human',
    })
  })

  it('orders duplicate names by stable id', () => {
    const byId = buildLocationConnectedPartyCharactersById(
      [
        {
          character: {
            id: 'char-b',
            name: 'Amber',
            summary: '',
            classIds: [],
            campaign: { id: 'camp-1', name: 'Test Campaign' },
          },
        },
        {
          character: {
            id: 'char-z',
            name: 'Zeta',
            summary: '',
            classIds: [],
            campaign: { id: 'camp-1', name: 'Test Campaign' },
          },
        },
      ],
      [
        {
          character: {
            id: 'char-a',
            name: 'Amber',
            vital: { status: 'alive' },
            species: { id: 'srd-cc-5.2.1:human' },
            classes: [],
          },
        },
      ],
      null,
    )

    expect([...byId.keys()]).toEqual(['char-a', 'char-b', 'char-z'])
  })

  it('omits restricted subclass names from NPC summaries when play context is set', () => {
    const phantomSubclassId = 'srd-cc-5.2.1:phantom-subclass'
    const npc = makeCampaignNpcListItem()
    const npcWithRestrictedSubclass = {
      ...npc,
      character: {
        ...npc.character,
        classes: [
          {
            classId: 'srd-cc-5.2.1:fighter',
            subclassId: phantomSubclassId,
            level: 3,
          },
        ],
      },
    }

    const byId = buildLocationConnectedPartyCharactersById(
      [],
      [npcWithRestrictedSubclass],
      catalogIndex,
      { context },
    )

    expect(byId.get(npc.character.id)?.summary).toBe('Dwarf · Level 3 Fighter')
    expect(byId.get(npc.character.id)?.summary).not.toMatch(/phantom/i)
  })
})
