import { describe, expect, it } from 'vitest'

import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../primitives/proficiency/character-creation-proficiency-rules'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { assembleCharacterBuildSheet, finalizePcCharacterBuild } from '../finalize'
import {
  builderTestCatalog,
  builderTestContext,
  createCharacterBuildContext,
} from '../../__tests__/fixtures/test-fixtures'
import type { CharacterClass } from '../../../../content/classes/class'

function makeCompleteDraft(): CharacterBuilderDraft {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: { name: 'Verna', alignment: 'ng', gender: 'female' },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    abilities: {
      method: 'standard-array',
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

describe('persisted sheet vs catalog edits', () => {
  it('keeps a finalized snapshot stable while a new build reflects catalog changes', () => {
    const draft = makeCompleteDraft()
    const persisted = finalizePcCharacterBuild(draft, builderTestContext)
    const storedSnapshot = structuredClone(persisted)

    const editedClass = {
      ...builderTestCatalog.classes.find((row) => row.id === 'srd-cc-5.2.1:fighter')!,
      features: [
        ...(builderTestCatalog.classes.find((row) => row.id === 'srd-cc-5.2.1:fighter')!.features ??
          []),
        {
          kind: 'custom' as const,
          id: 'extra-languages',
          name: 'Extra Languages',
          level: 1,
          grantGroups: [
            {
              grants: [{ id: 'extra-lang', kind: 'languages' as const, languageIds: ['draconic'] }],
            },
          ],
        },
      ],
    } satisfies CharacterClass

    const editedContext = createCharacterBuildContext({
      catalog: {
        ...builderTestCatalog,
        classes: builderTestCatalog.classes.map((row) =>
          row.id === editedClass.id ? editedClass : row,
        ),
      },
    })

    const nextSheet = assembleCharacterBuildSheet(draft, editedContext)

    expect(storedSnapshot).toEqual(persisted)
    expect(nextSheet.proficiencies.languages.map((row) => row.language)).toContain('draconic')
    expect(persisted.proficiencies.languages.map((row) => row.language)).not.toContain('draconic')
  })
})
