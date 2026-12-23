import { describe, expect, it } from 'vitest'

import { defineSenseTemplate } from '../../../../content/creature/traits/sense-templates'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { resolveChoiceSetsFromActiveCohort } from '../../resolvers/grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../../resolvers/grants/collect-active-character-grants'
import { CHOICE_SOURCE_RESOLVERS } from '../../resolvers/registry/choice-sources'
import { assembleCharacterBuildSheet, CharacterBuildFinalizationError } from '../finalize'
import {
  resolveCharacterBuild,
  resolutionChoiceSets,
} from '../../resolution/resolve-character-build'
import { validateCharacterBuild } from '../../validate/validate-character-build'
import {
  builderTestCatalog,
  createCharacterBuildContext,
} from '../../__tests__/fixtures/test-fixtures'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../primitives/proficiency/character-creation-proficiency-rules'
import { indexCharacterBuildCatalog } from '../../context'
import type { CharacterClass } from '../../../../content/classes/class'
import type { Feat } from '../../../../content/feat'
import type { Species } from '../../../../content/species'

const alertFeat = {
  id: 'srd-cc-5.2.1:alert',
  slug: 'alert',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Alert',
  category: 'origin',
  repeatable: { allowed: false },
  description: '<p>Fixture origin feat.</p>',
} satisfies Feat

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
  it('requires earned feat choices at full completeness and applies configured picks to the sheet', () => {
    const context = createCharacterBuildContext({
      catalog: {
        ...builderTestCatalog,
        species: [advisoryFeatSpecies, ...builderTestCatalog.species],
        feats: [alertFeat],
      },
    })
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const draft = completeDraftForSpecies(advisoryFeatSpecies.id)
    const resolution = resolveCharacterBuild(draft, context)
    const featChoice = resolutionChoiceSets(resolution)!.find((choice) =>
      choice.id.endsWith(':trait:versatile:grant:feat-choice-1'),
    )
    expect(featChoice).toMatchObject({ choiceType: 'feat', required: true })

    const validation = validateCharacterBuild(draft, context, 'finalSubmit', { resolution })
    expect(validation.ok).toBe(false)
    expect(
      validation.issues.some(
        (issue) => issue.code === 'choice_set_unsatisfied' && issue.choiceSetId === featChoice?.id,
      ),
    ).toBe(true)
    expect(() => assembleCharacterBuildSheet(draft, context)).toThrow(
      CharacterBuildFinalizationError,
    )

    const originOccurrence = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: catalogIndex.classes.get(draft.class.classId!)!,
      buildContext: context,
    }).find(
      (row) =>
        row.grant.kind === 'featChoice' &&
        row.grant.id === 'feat-choice-1' &&
        row.sources[0]?.grantId === 'versatile',
    )!
    const completedDraft = {
      ...draft,
      choiceSelections: {
        ...draft.choiceSelections,
        [featChoice!.id]: [alertFeat.id],
      },
      featConfigurations: {
        [originOccurrence.key]: { kind: 'simple' as const },
      },
    }

    const sheet = assembleCharacterBuildSheet(completedDraft, context)
    expect(sheet.feats).toEqual([
      expect.objectContaining({
        featId: alertFeat.id,
        occurrenceKey: originOccurrence.key,
        choices: { kind: 'simple' },
      }),
    ])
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
