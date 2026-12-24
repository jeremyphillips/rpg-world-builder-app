import { describe, expect, it } from 'vitest'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
} from '../fixtures/character-builder-fixtures'
import { makeCampaignNpcListItem } from '../fixtures/character-fixtures'
import { buildConnectionSheetData } from './connection-sheet-data.lib'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)

describe('buildConnectionSheetData', () => {
  it('does not leak restricted subclass names in NPC picker summaries', () => {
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

    const sheetData = buildConnectionSheetData({
      campaignId: 'camp-1',
      characterId: 'char-other',
      subjectKind: 'pc',
      canEdit: true,
      organizations: [],
      locations: [],
      locationsPending: false,
      locationsError: null,
      locationsHasData: true,
      campaignCharacters: [],
      campaignNpcs: [npcWithRestrictedSubclass],
      catalogIndex,
      buildContext: context,
    })

    const npcOption = sheetData.campaignCharacterOptions.find(
      (option) => option.id === npc.character.id,
    )

    expect(npcOption?.summary).toBe('Dwarf · Level 3 Fighter')
    expect(npcOption?.summary).not.toMatch(/phantom/i)
  })
})
