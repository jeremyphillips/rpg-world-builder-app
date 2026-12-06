import { describe, expect, it } from 'vitest'

import type { CharacterClass } from '../../../../../content/classes/class'
import type { Species } from '../../../../../content/species'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import { indexCharacterBuildCatalog, type CharacterBuildCatalog } from '../../../context'
import { proficiencyTestCatalog } from '../../../__tests__/fixtures/proficiency-test-fixtures'
import { collectActiveCharacterGrants } from '../collect-active-character-grants'
import { resolveChoiceSetsFromActiveCohort } from '../active-grant-choice-sets'
import { assembleLanguageProficiencyEntries } from '../../../assembly/assemble-language-proficiencies'
import { createCharacterBuildContext } from '../../../__tests__/fixtures/test-fixtures'

const languageClass = {
  ...proficiencyTestCatalog.classes[0]!,
  features: [
    {
      id: 'language-training',
      name: 'Language Training',
      level: 1,
      kind: 'custom' as const,
      grantGroups: [
        {
          grants: [
            { id: 'common-fixed', kind: 'languages' as const, languageIds: ['common'] },
            {
              id: 'bonus-language',
              kind: 'languageChoice' as const,
              choose: 1,
              from: ['elvish', 'dwarvish'],
            },
          ],
        },
      ],
    },
  ],
} satisfies CharacterClass

const catalog: CharacterBuildCatalog = {
  ...proficiencyTestCatalog,
  classes: [languageClass],
}

const duplicateTemplateSpecies = {
  id: 'srd-cc-5.2.1:elf',
  slug: 'elf',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Elf',
  description: '<p>Keen and magical.</p>',
  creatureType: 'humanoid',
  sizes: ['medium'],
  movement: { walk: 30 },
  traits: [
    { kind: 'template', id: 'magic-resistance', templateId: 'magic-resistance' },
    { kind: 'template', id: 'magic-resistance-again', templateId: 'magic-resistance' },
    { kind: 'template', id: 'hidden', templateId: 'pack-tactics', available: false },
  ],
} satisfies Species

describe('collectActiveCharacterGrants cohort expansion', () => {
  it('expands template traits as separate occurrences and drops unavailable rows', () => {
    const catalog: CharacterBuildCatalog = {
      ...proficiencyTestCatalog,
      species: [duplicateTemplateSpecies],
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: duplicateTemplateSpecies.id },
    }
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex: indexCharacterBuildCatalog(catalog),
    })
    const magic = cohort.filter((row) => row.grant.kind === 'rollAdjustment')

    expect(magic).toHaveLength(2)
    expect(magic.map((row) => row.sources[0]?.grantId)).toEqual([
      'magic-resistance',
      'magic-resistance-again',
    ])
    expect(cohort.some((row) => row.sources.some((source) => source.grantId === 'hidden'))).toBe(
      false,
    )
  })
})

describe('collectActiveCharacterGrants parity', () => {
  it('uses the same cohort for language choice sets and language assembly', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: languageClass.id, level: 1 },
    }
    const catalogIndex = indexCharacterBuildCatalog(catalog)
    const context = createCharacterBuildContext()
    const characterClass = catalogIndex.classes.get(languageClass.id)!

    const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass })
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex)
    const languageChoices = choiceSets.filter((choice) => choice.choiceType === 'language')
    const fixedLanguage = cohort.find((row) => row.grant.kind === 'languages')

    const assembledLanguages = assembleLanguageProficiencyEntries(
      draft,
      context,
      catalogIndex.languages,
      choiceSets,
      characterClass,
      context,
      catalogIndex,
    )

    expect(fixedLanguage?.key).toBeDefined()
    expect(languageChoices).toHaveLength(1)
    expect(assembledLanguages.some((row) => row.language === 'common')).toBe(true)
    expect(fixedLanguage?.sources[0]?.grantRowId).toBe('common-fixed')
  })
})
