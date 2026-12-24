import { describe, expect, it } from 'vitest'

import type { CharacterClass, ResolvedSubclass } from '../../../../../content/classes/class'
import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '../../../../../content/lib/campaign-access'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import { indexCharacterBuildCatalog } from '../../../context'
import { resolveAvailableChoices } from '../../registry/resolve-choices'
import { collectActiveCharacterGrants } from '../collect-active-character-grants'
import { resolveChoiceSetsFromActiveCohort } from '../active-grant-choice-sets'
import { assembleGrantedSpells } from '../../../assembly/assemble-granted-spells'
import { finalizePcCharacterBuild } from '../../../finalize/finalize'
import {
  resolutionChoiceSets,
  resolveCharacterBuild,
} from '../../../resolution/resolve-character-build'
import {
  builderTestCatalog,
  championSubclass,
  createCharacterBuildContext,
  defenseFightingStyleFeat,
  dwarfSpecies,
} from '../../../__tests__/fixtures/test-fixtures'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../../primitives/proficiency/character-creation-proficiency-rules'
import { proficiencyTestCatalog } from '../../../__tests__/fixtures/proficiency-test-fixtures'

const LIFE_DOMAIN_SPELL_IDS = [
  'srd-cc-5.2.1:aid',
  'srd-cc-5.2.1:bless',
  'srd-cc-5.2.1:cure-wounds',
  'srd-cc-5.2.1:lesser-restoration',
] as const

const clericClass = {
  id: 'srd-cc-5.2.1:cleric',
  slug: 'cleric',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Cleric',
  primaryAbilities: ['wis'],
  hitDie: 8,
  proficiencies: {
    savingThrows: ['wis', 'cha'],
    armor: { categories: ['light', 'medium'], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [
    {
      id: 'cleric-subclass',
      kind: 'subclass-choice' as const,
      level: 3,
      name: 'Subclass Choice',
    },
  ],
} satisfies CharacterClass

const lifeDomainSubclass = {
  id: 'srd-cc-5.2.1:life-domain',
  slug: 'life-domain',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  classId: clericClass.id,
  name: 'Life Domain',
  tagline: 'Preserve and Heal Those in Need',
  description: '<p>Life Domain</p>',
  features: [
    {
      kind: 'custom' as const,
      id: 'life-domain-spells',
      name: 'Life Domain Spells',
      level: 3,
      grantGroups: [
        {
          grants: [
            {
              id: 'aid-spells',
              kind: 'spells' as const,
              ability: 'wis',
              spellIds: [...LIFE_DOMAIN_SPELL_IDS],
              availability: 'always_prepared' as const,
            },
          ],
        },
      ],
    },
  ],
  campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
} satisfies ResolvedSubclass

const lifeDomainSpellCatalog = LIFE_DOMAIN_SPELL_IDS.map((id) => ({
  id,
  slug: id.split(':')[1]!,
  name: id.split(':')[1]!.replace(/-/g, ' '),
}))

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
          grants: [{ id: 'common-fixed', kind: 'languages' as const, languageIds: ['common'] }],
        },
      ],
    },
  ],
} satisfies CharacterClass

const languageSubclass = {
  ...championSubclass,
  id: 'srd-cc-5.2.1:language-subclass',
  slug: 'language-subclass',
  classId: languageClass.id,
  features: [
    {
      kind: 'custom' as const,
      id: 'bonus-tongue',
      name: 'Bonus Tongue',
      level: 1,
      grantGroups: [
        {
          grants: [
            {
              id: 'draconic-bonus',
              kind: 'languages' as const,
              languageIds: ['draconic'],
            },
          ],
        },
      ],
    },
  ],
}

function fighterLevelSevenDraft(subclassId: string | undefined) {
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    identity: {
      name: 'Brakka',
      alignment: 'ng' as const,
      gender: 'female' as const,
    },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: {
      classId: 'srd-cc-5.2.1:fighter',
      level: 7 as const,
      ...(subclassId ? { subclassId } : {}),
    },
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

  if (!subclassId) return draft

  const context = createCharacterBuildContext({ catalog: builderTestCatalog })
  const resolution = resolveCharacterBuild(draft, context)
  const championStyleChoice = (resolutionChoiceSets(resolution) ?? []).find(
    (choiceSet) =>
      choiceSet.choiceType === 'feat' &&
      choiceSet.provenance?.ownerKind === 'subclass' &&
      choiceSet.id.includes('additional-fighting-style'),
  )
  if (!championStyleChoice) return draft

  return {
    ...draft,
    choiceSelections: {
      ...draft.choiceSelections,
      [championStyleChoice.id]: [defenseFightingStyleFeat.id],
    },
  }
}

describe('subclass grant adoption', () => {
  it('surfaces Champion level 7 fighting-style grant only while Champion is selected', () => {
    const context = createCharacterBuildContext({ catalog: builderTestCatalog })
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)

    const withChampion = collectActiveCharacterGrants({
      draft: fighterLevelSevenDraft(championSubclass.id),
      catalogIndex,
      characterClass: catalogIndex.classes.get('srd-cc-5.2.1:fighter'),
    })
    const championGrant = withChampion.find(
      (row) => row.sources[0]?.grantId === 'additional-fighting-style',
    )
    expect(championGrant?.sources[0]).toMatchObject({
      kind: 'subclassFeature',
      sourceId: championSubclass.id,
    })

    const choiceSets = resolveChoiceSetsFromActiveCohort(withChampion, catalogIndex)
    expect(
      choiceSets.some(
        (choice) =>
          choice.choiceType === 'feat' &&
          choice.provenance?.ownerKind === 'subclass' &&
          choice.provenance?.ownerLabel === 'Champion',
      ),
    ).toBe(true)

    const withoutSubclass = collectActiveCharacterGrants({
      draft: fighterLevelSevenDraft(undefined),
      catalogIndex,
      characterClass: catalogIndex.classes.get('srd-cc-5.2.1:fighter'),
    })
    expect(
      withoutSubclass.some((row) => row.sources[0]?.grantId === 'additional-fighting-style'),
    ).toBe(false)
  })

  it('keeps class cohort grants when subclass-only grants are cleared', () => {
    const catalog = {
      ...proficiencyTestCatalog,
      classes: [languageClass],
      subclasses: [languageSubclass],
    }
    const catalogIndex = indexCharacterBuildCatalog(catalog)
    const characterClass = catalogIndex.classes.get(languageClass.id)

    const withSubclass = collectActiveCharacterGrants({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: languageClass.id, level: 1, subclassId: languageSubclass.id },
      },
      catalogIndex,
      characterClass,
    })

    const withoutSubclass = collectActiveCharacterGrants({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: languageClass.id, level: 1 },
      },
      catalogIndex,
      characterClass,
    })

    expect(
      withSubclass.some(
        (row) => row.grant.kind === 'languages' && row.grant.id === 'draconic-bonus',
      ),
    ).toBe(true)
    expect(
      withoutSubclass.some(
        (row) => row.grant.kind === 'languages' && row.grant.id === 'draconic-bonus',
      ),
    ).toBe(false)
    expect(
      withoutSubclass.some(
        (row) => row.grant.kind === 'languages' && row.grant.id === 'common-fixed',
      ),
    ).toBe(true)
  })

  it('does not register a separate subclass choice-source resolver', () => {
    const context = createCharacterBuildContext({ catalog: builderTestCatalog })
    const draft = fighterLevelSevenDraft(championSubclass.id)
    const choices = resolveAvailableChoices(draft, context)
    const championFeatChoice = choices.find((choice) =>
      choice.id.includes('additional-fighting-style'),
    )

    expect(championFeatChoice?.sourceType).toBe('class')
    expect(championFeatChoice?.provenance?.ownerKind).toBe('subclass')
  })

  it('assembles Life Domain always-prepared spells with subclassFeature provenance when selected', () => {
    const catalog = {
      species: [dwarfSpecies],
      classes: [clericClass],
      subclasses: [lifeDomainSubclass],
      spells: lifeDomainSpellCatalog as never,
      equipment: [],
      skillProficiencies: [],
      organizations: [],
      feats: [],
      languages: builderTestCatalog.languages,
    }
    const catalogIndex = indexCharacterBuildCatalog(catalog)
    const draftWithLife = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: clericClass.id,
        level: 3 as const,
        subclassId: lifeDomainSubclass.id,
      },
    }
    const draftWithoutSubclass = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: clericClass.id, level: 3 as const },
    }
    const characterClass = catalogIndex.classes.get(clericClass.id)

    const granted = assembleGrantedSpells(draftWithLife, catalogIndex, characterClass)
    expect(granted.map((row) => row.spellId).sort()).toEqual([...LIFE_DOMAIN_SPELL_IDS].sort())
    for (const entry of granted) {
      expect(entry.sources).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            kind: 'subclassFeature',
            sourceId: lifeDomainSubclass.id,
            grantId: 'life-domain-spells',
          }),
        ]),
      )
      expect(entry.access?.alwaysPrepared).toBe(true)
    }

    expect(assembleGrantedSpells(draftWithoutSubclass, catalogIndex, characterClass)).toHaveLength(
      0,
    )
  })

  it('finalizes optional subclassId on the class entry and omits it when absent', () => {
    const context = createCharacterBuildContext({ catalog: builderTestCatalog })

    const withSubclass = finalizePcCharacterBuild(
      fighterLevelSevenDraft(championSubclass.id),
      context,
    )
    expect(withSubclass.classes).toEqual([
      { classId: 'srd-cc-5.2.1:fighter', level: 7, subclassId: championSubclass.id },
    ])

    const withoutSubclass = finalizePcCharacterBuild(fighterLevelSevenDraft(undefined), context)
    expect(withoutSubclass.classes).toEqual([{ classId: 'srd-cc-5.2.1:fighter', level: 7 }])
  })
})
