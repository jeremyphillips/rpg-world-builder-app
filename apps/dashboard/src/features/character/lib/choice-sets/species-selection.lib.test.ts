import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import { buildHeritageSelectionPatch } from './species-selection.lib'

describe('species-selection.lib', () => {
  it('buildHeritageSelectionPatch syncs choiceSelections and heritageId', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: {
        speciesId: 'srd-cc-5.2.1:elf',
      },
    }

    expect(buildHeritageSelectionPatch(draft, 'species:srd-cc-5.2.1:elf:heritage', 'drow')).toEqual(
      {
        choiceSelections: {
          'species:srd-cc-5.2.1:elf:heritage': ['drow'],
        },
        species: {
          speciesId: 'srd-cc-5.2.1:elf',
          heritageId: 'drow',
        },
      },
    )
  })
})
