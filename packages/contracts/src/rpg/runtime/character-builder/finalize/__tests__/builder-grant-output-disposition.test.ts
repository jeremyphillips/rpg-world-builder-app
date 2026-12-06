import { describe, expect, it } from 'vitest'

import { defineSenseTemplate } from '../../../../content/creature/traits/sense-templates'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { resolveAvailableChoices } from '../../resolvers/registry/resolve-choices'
import { resolveChoiceSetsFromActiveCohort } from '../../resolvers/grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../../resolvers/grants/collect-active-character-grants'
import { CHOICE_SOURCE_RESOLVERS } from '../../resolvers/registry/choice-sources'
import { assembleCharacterBuildSheet } from '../finalize'
import {
  builderTestCatalog,
  createCharacterBuildContext,
} from '../../__tests__/fixtures/test-fixtures'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../primitives/proficiency/character-creation-proficiency-rules'
import { indexCharacterBuildCatalog } from '../../context'
import type { CharacterClass } from '../../../../content/classes/class'
import type { Species } from '../../../../content/species'

const advisoryFeatSpecies = {
  ...builderTestCatalog.species[0]!,
  id: 'srd-cc-5.2.1:human-feat-fixture',
  slug: 'human-feat-fixture',
  name: 'Human Feat Fixture',
  traits: [
    {
      kind: 'custom' as const,
      id: 'versatile',
      name: 'Versatile',
      grantGroups: [
        {
          grants: [
            {
              id: 'feat-choice-1',
              kind: 'featChoice' as const,
              category: 'origin' as const,
              choose: 1,
            },
          ],
        },
      ],
    },
  ],
} satisfies Species

const senseTemplateSpecies = {
  ...builderTestCatalog.species[0]!,
  id: 'srd-cc-5.2.1:elf-sense-fixture',
  slug: 'elf-sense-fixture',
  name: 'Elf Sense Fixture',
  traits: [
    {
      kind: 'template' as const,
      id: 'darkvision',
      templateId: defineSenseTemplate('darkvision'),
      config: { range: 60 },
    },
  ],
} satisfies Species

const resistanceSpecies = {
  ...builderTestCatalog.species[0]!,
  id: 'srd-cc-5.2.1:resistance-fixture',
  slug: 'resistance-fixture',
  name: 'Resistance Fixture',
  traits: [
    {
      kind: 'custom' as const,
      id: 'tough-skin',
      name: 'Tough Skin',
      grantGroups: [
        {
          grants: [
            {
              id: 'fire-res',
              kind: 'resistances' as const,
              damageTypes: ['fire'],
            },
          ],
        },
      ],
    },
  ],
} satisfies Species

function completeDraftForSpecies(speciesId: string, extraChoices: Record<string, string[]> = {}) {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: {
      name: 'Verna',
      alignment: 'ng' as const,
      gender: 'female' as const,
      narrative: { backstory: 'Fixture character.' },
    },
    species: { speciesId },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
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
      ...extraChoices,
    },
  }
}

describe('builder grant output dispositions', () => {
  it('keeps feat choices advisory and never applies them to the sheet', () => {
    const context = createCharacterBuildContext({
      catalog: {
        ...builderTestCatalog,
        species: [advisoryFeatSpecies, ...builderTestCatalog.species],
      },
    })
    const draft = completeDraftForSpecies(advisoryFeatSpecies.id)

    const featChoice = resolveAvailableChoices(draft, context).find((choice) =>
      choice.id.endsWith(':trait:versatile:grant:feat-choice-1'),
    )
    expect(featChoice).toMatchObject({ choiceType: 'feat', required: false })

    const sheet = assembleCharacterBuildSheet(draft, context)
    expect(sheet.feats).toEqual([])
    expect(sheet).not.toHaveProperty('senses')
    expect(sheet).not.toHaveProperty('resistances')
  })

  it('does not project sense or resistance cohort grants onto the sheet', () => {
    const context = createCharacterBuildContext({
      catalog: {
        ...builderTestCatalog,
        species: [senseTemplateSpecies, resistanceSpecies, ...builderTestCatalog.species],
      },
    })

    for (const species of [senseTemplateSpecies, resistanceSpecies]) {
      const draft = completeDraftForSpecies(species.id)
      const catalogIndex = indexCharacterBuildCatalog(context.catalog)
      const cohort = collectActiveCharacterGrants({ draft, catalogIndex })
      const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex)

      expect(cohort.some((row) => row.grant.kind === 'sense')).toBe(
        species === senseTemplateSpecies,
      )
      expect(cohort.some((row) => row.grant.kind === 'resistances')).toBe(
        species === resistanceSpecies,
      )
      expect(choiceSets).toEqual([])

      const sheet = assembleCharacterBuildSheet(draft, context)
      expect(sheet).not.toHaveProperty('senses')
      expect(sheet).not.toHaveProperty('resistances')
    }
  })

  it('does not treat subclass feature grants as active builder sources', () => {
    expect(CHOICE_SOURCE_RESOLVERS.some((resolver) => resolver.name.includes('Subclass'))).toBe(
      false,
    )

    const selectedClass = {
      ...builderTestCatalog.classes[0]!,
      id: 'srd-cc-5.2.1:fighter-selected',
      slug: 'fighter-selected',
      features: [],
    } satisfies CharacterClass
    const unselectedSubclassLikeClass = {
      id: 'srd-cc-5.2.1:subclass-host',
      slug: 'subclass-host',
      name: 'Subclass Host',
      rulesetId: 'srd-cc-5.2.1',
      catalogLayer: 'system',
      status: 'published',
      campaignId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      primaryAbilities: ['str'],
      hitDie: 10,
      proficiencies: builderTestCatalog.classes[0]!.proficiencies,
      characterCreation: builderTestCatalog.classes[0]!.characterCreation,
      features: [
        {
          kind: 'custom' as const,
          id: 'subclass-only',
          name: 'Subclass Only',
          level: 1,
          grantGroups: [
            {
              grants: [
                {
                  id: 'should-not-apply',
                  kind: 'languages' as const,
                  languageIds: ['draconic'],
                },
              ],
            },
          ],
        },
      ],
    } satisfies CharacterClass

    const context = createCharacterBuildContext({
      catalog: {
        ...builderTestCatalog,
        classes: [selectedClass, unselectedSubclassLikeClass],
      },
    })
    const draft = completeDraftForSpecies(builderTestCatalog.species[0]!.id)
    draft.class.classId = selectedClass.id
    draft.choiceSelections['class:srd-cc-5.2.1:fighter:class-skills'] =
      draft.choiceSelections['class:srd-cc-5.2.1:fighter:class-skills']!
    draft.choiceSelections[`class:${selectedClass.id}:class-skills`] = [
      'srd-cc-5.2.1:athletics',
      'srd-cc-5.2.1:acrobatics',
    ]

    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex: indexCharacterBuildCatalog(context.catalog),
    })
    expect(cohort.some((row) => row.sources[0]?.grantId === 'subclass-only')).toBe(false)
  })
})
