import { describe, expect, it } from 'vitest'

import { equipmentSchema } from '../../../../../content/equipment'
import type { ClassStored } from '../../../../../content/classes/class'
import { assembleCharacterProficiencies } from '../../../assembly/assemble-proficiencies'
import { resolveClassToolChoiceSets } from '../../../resolvers/class/resolve-class-tool-choice-sets'
import { buildChoiceSetId } from '../../../choice-set'
import { indexCharacterBuildCatalog } from '../../../context'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import { builderTestContext } from '../../../__tests__/fixtures/test-fixtures'
import { deriveEquipmentRecommendations } from '../derive-equipment-recommendations'
import { resolveEquipmentPickerItems } from '../resolve-equipment-picker-items'
import {
  compareEquipmentPickerItemsByRecommendation,
  type EquipmentPickerItem,
} from '../../inventory/equipment-picker-item'
import { compareIntentionalEquipmentRanking } from '../equipment-ranking-policy'
import { listClassStartingEquipmentCandidateSpecificity } from '../derive-starting-equipment-recommendation-contributions'
import type { ResolvedEquipmentOption } from '../project-equipment-option-facts'
import {
  nestedStartingEquipmentChoiceSetId,
  startingEquipmentChoiceSetId,
} from '../../starting/resolve-starting-equipment-choice-sets'
import { rogueClass } from '../../../__tests__/fixtures/proficiency-test-fixtures'

const RULESET = 'srd-cc-5.2.1' as const

const CONTENT_META = {
  rulesetId: RULESET,
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as const

const chainMail = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:chain-mail`,
  slug: 'chain-mail',
  name: 'Chain Mail',
  description: '',
  cost: { amount: 75, currency: 'gp' },
  weight: { value: 55, unit: 'lb' },
  kind: 'armor',
  category: 'heavy',
  baseAcOffset: 6,
  stealthDisadvantage: true,
  abilityScoreRequirements: { str: 13 },
})

const longsword = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:longsword`,
  slug: 'longsword',
  name: 'Longsword',
  description: '',
  cost: { amount: 15, currency: 'gp' },
  weight: { value: 3, unit: 'lb' },
  kind: 'weapon',
  category: 'martial',
  mode: 'melee',
  damage: { dice: { count: 1, faces: 8 } },
  damageType: 'slashing',
  properties: [],
  mastery: 'sap',
})

const dagger = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:dagger`,
  slug: 'dagger',
  name: 'Dagger',
  description: '',
  cost: { amount: 2, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'weapon',
  category: 'simple',
  mode: 'melee',
  damage: { dice: { count: 1, faces: 4 } },
  damageType: 'piercing',
  properties: ['finesse', 'light', 'thrown'],
  mastery: 'nick',
  range: { normal: 20, long: 60 },
})

const thievesTools = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:thieves-tools`,
  slug: 'thieves-tools',
  name: "Thieves' Tools",
  description: '',
  cost: { amount: 25, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'thieves',
  ability: 'dex',
  utilizes: [{ description: 'Pick a lock', dc: 15 }],
})

const arcaneCrystal = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:crystal`,
  slug: 'crystal',
  name: 'Crystal',
  description: '',
  cost: { amount: 10, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'spellcasting',
  spellcastingGearKind: 'arcane_focus',
})

const holySymbol = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:holy-symbol`,
  slug: 'holy-symbol',
  name: 'Holy Symbol',
  description: '',
  cost: { amount: 5, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'spellcasting',
  spellcastingGearKind: 'holy_symbol',
  holySymbolUsage: ['held'],
})

const spellbook = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:spellbook`,
  slug: 'spellbook',
  name: 'Spellbook',
  description: '',
  cost: { amount: 50, currency: 'gp' },
  weight: { value: 3, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'spellcasting',
  spellcastingGearKind: 'spellbook',
})

const componentPouch = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:component-pouch`,
  slug: 'component-pouch',
  name: 'Component Pouch',
  description: '',
  cost: { amount: 25, currency: 'gp' },
  weight: { value: 2, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'spellcasting',
  spellcastingGearKind: 'component_pouch',
})

const rope = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:rope`,
  slug: 'rope',
  name: 'Rope',
  description: '',
  cost: { amount: 1, currency: 'gp' },
  weight: { value: 5, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'general',
})

const storedFighter: ClassStored = {
  ...CONTENT_META,
  id: `${RULESET}:fighter`,
  slug: 'fighter',
  name: 'Fighter',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: ['light', 'medium', 'heavy', 'shields'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [],
  characterCreation: {
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'heavy-armor',
          label: 'Heavy Armor',
          items: [
            {
              id: 'chain-mail',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'chain-mail' },
              quantity: 1,
              equipped: true,
            },
            {
              id: 'longsword',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'longsword' },
              quantity: 1,
              equipped: true,
            },
          ],
          wealth: { gp: 4 },
        },
      ],
    },
  },
}

const storedWizard: ClassStored = {
  ...CONTENT_META,
  id: `${RULESET}:wizard`,
  slug: 'wizard',
  name: 'Wizard',
  primaryAbilities: ['int'],
  hitDie: 6,
  spellcasting: {
    slotProgressionId: 'full-caster',
    ability: 'int',
    spellSelection: {
      model: 'prepareFromLearnedCollection',
      collection: 'spellbook',
      acquisition: { curve: { rows: [{ level: 1, count: 6 }] }, extension: 'zero' },
      change: { kind: 'replace', trigger: 'longRest', limit: 'all' },
    },
    progression: {
      preparedSpells: { curve: { rows: [{ level: 1, count: 4 }] }, extension: 'carryForward' },
    },
    requiredGear: ['spellbook'],
    focusKinds: ['arcane_focus'],
  },
  proficiencies: {
    savingThrows: ['int', 'wis'],
    armor: { categories: [], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [
    {
      kind: 'spellcasting',
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
    },
  ],
  characterCreation: {
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'standard-equipment',
          label: 'Standard Equipment',
          items: [
            {
              id: 'dagger',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'dagger' },
              quantity: 2,
            },
          ],
          wealth: { gp: 5 },
        },
      ],
    },
  },
}

function deriveWithClassToolChoiceSets(
  characterClass: ClassStored,
  equipment: Parameters<typeof buildContext>[1],
  draftPatch?: Parameters<typeof buildContext>[2],
) {
  const built = buildContext(characterClass, equipment, draftPatch)
  const choiceSets = resolveClassToolChoiceSets(built.draft, built.catalogIndex)
  const proficiencies = assembleCharacterProficiencies(
    built.draft,
    built.catalogIndex,
    choiceSets,
    characterClass,
    builderTestContext,
  )
  return {
    ...built,
    proficiencies,
    recommendations: deriveEquipmentRecommendations({
      characterClass,
      catalogIndex: built.catalogIndex,
      proficiencies,
      draft: built.draft,
      choiceSets,
    }),
  }
}

function startingEquipmentBrowseFact(
  recommendations: ReturnType<typeof deriveEquipmentRecommendations>,
  equipmentId: string,
) {
  const resolved = recommendations.get(equipmentId)?.resolved
  const signal = resolved?.recommendation.signals.find(
    (entry) => entry.reason === 'startingEquipment',
  )
  return {
    strength: resolved?.recommendation.strength,
    specificity: signal?.specificity,
    source: signal?.source,
    proficient: resolved?.state.compatibility?.proficient,
  }
}

function buildContext(
  characterClass: ClassStored,
  equipment: Parameters<typeof indexCharacterBuildCatalog>[0]['equipment'],
  draftPatch?: Partial<ReturnType<typeof createEmptyCharacterBuilderDraft>>,
) {
  const catalogIndex = indexCharacterBuildCatalog({
    species: [],
    classes: [characterClass],
    spells: [],
    equipment,
    skillProficiencies: [],
    organizations: [],
    feats: [],
    languages: [],
  })
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: characterClass.id, level: 1 as const },
    ...draftPatch,
  }
  const proficiencies = assembleCharacterProficiencies(
    draft,
    catalogIndex,
    [],
    characterClass,
    builderTestContext,
  )
  return { catalogIndex, proficiencies, draft }
}

function weaponNamed(slug: string, name: string) {
  return equipmentSchema.parse({
    ...longsword,
    id: `${RULESET}:${slug}`,
    slug,
    name,
  })
}

function rankingItem(
  equipment: EquipmentPickerItem['equipment'],
  resolved: ResolvedEquipmentOption | undefined,
): EquipmentPickerItem {
  return {
    equipment,
    state: {
      isAvailable: true,
      isRecommended: false,
      disabledReasons: [],
      isProficient: resolved?.state.compatibility?.proficient ?? true,
      isWithinRemainingBudget: true,
      purchaseAvailability: { status: 'available' },
      recommendation: { tier: 'neutral', reasons: [], specificity: 'broad_pool' },
      resolved,
    },
  }
}

describe('deriveEquipmentRecommendations', () => {
  it('classifies fighter proficient gear as compatible without purchase recommendations for granted items', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(
      storedFighter,
      [chainMail, longsword, dagger, rope],
      {
        choiceSelections: {
          [startingEquipmentChoiceSetId(storedFighter.id)]: ['heavy-armor'],
        },
      },
    )

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedFighter,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(chainMail.id)?.tier).toBe('neutral')
    expect(recommendations.get(chainMail.id)?.resolved?.state.compatibility?.proficient).toBe(true)
    expect(recommendations.get(longsword.id)?.tier).toBe('neutral')
    expect(recommendations.get(dagger.id)?.tier).toBe('neutral')
    expect(recommendations.get(dagger.id)?.resolved?.state.compatibility?.proficient).toBe(true)
    expect(recommendations.get(rope.id)).toMatchObject({ tier: 'neutral', reasons: [] })
  })

  it('ranks starting-equipment candidates from every package without following the selected one', () => {
    const mace = weaponNamed('mace', 'Mace')
    const warhammer = weaponNamed('warhammer', 'Warhammer')
    const greatsword = weaponNamed('greatsword', 'Greatsword')
    const cleric: ClassStored = {
      ...storedFighter,
      id: `${RULESET}:cleric`,
      slug: 'cleric',
      name: 'Cleric',
      characterCreation: {
        startingEquipment: {
          choose: 1,
          options: [
            {
              id: 'mace-pack',
              label: 'Mace',
              items: [
                {
                  id: 'mace',
                  kind: 'grant',
                  target: { source: 'equipment', equipmentSlug: 'mace' },
                  quantity: 1,
                },
              ],
            },
            {
              id: 'warhammer-pack',
              label: 'Warhammer',
              items: [
                {
                  id: 'warhammer',
                  kind: 'grant',
                  target: { source: 'equipment', equipmentSlug: 'warhammer' },
                  quantity: 1,
                },
              ],
            },
          ],
        },
      },
    }
    const catalog = [mace, warhammer, greatsword]

    const specificity = listClassStartingEquipmentCandidateSpecificity({
      characterClass: cleric,
      equipment: new Map(catalog.map((row) => [row.id, row])),
    })
    expect(specificity.get(mace.id)).toBe('exact')
    expect(specificity.get(warhammer.id)).toBe('exact')
    expect(specificity.has(greatsword.id)).toBe(false)

    const orderFor = (optionId: string) => {
      const { catalogIndex, proficiencies, draft } = buildContext(cleric, catalog, {
        choiceSelections: {
          [startingEquipmentChoiceSetId(cleric.id)]: [optionId],
        },
      })
      const recommendations = deriveEquipmentRecommendations({
        characterClass: cleric,
        catalogIndex,
        proficiencies,
        draft,
        choiceSets: [],
      })
      expect(recommendations.get(mace.id)?.tier).toBe('neutral')
      expect(recommendations.get(mace.id)?.resolved?.recommendation.strength).toBe('compatible')
      expect(recommendations.get(warhammer.id)?.resolved?.recommendation.strength).toBe(
        'compatible',
      )
      expect(recommendations.get(greatsword.id)?.resolved?.recommendation).toEqual({
        strength: 'neutral',
        signals: [],
      })

      return [mace, warhammer, greatsword]
        .map((equipment) => rankingItem(equipment, recommendations.get(equipment.id)?.resolved))
        .sort((left, right) =>
          compareIntentionalEquipmentRanking(left, right, {
            preferMartialWeaponBrowseOrder: false,
          }),
        )
        .map((item) => item.equipment.slug)
    }

    expect(orderFor('mace-pack')).toEqual(['mace', 'warhammer', 'greatsword'])
    expect(orderFor('warhammer-pack')).toEqual(['mace', 'warhammer', 'greatsword'])
  })

  it('does not turn missing proficiency into a not-recommended tier', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(
      storedWizard,
      [chainMail, longsword, dagger],
      {
        choiceSelections: {
          [startingEquipmentChoiceSetId(storedWizard.id)]: ['standard-equipment'],
        },
      },
    )

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(chainMail.id)?.tier).toBe('neutral')
    expect(recommendations.get(chainMail.id)?.resolved?.state.compatibility?.proficient).toBe(false)
    expect(recommendations.get(longsword.id)?.tier).toBe('neutral')
    expect(recommendations.get(longsword.id)?.resolved?.state.compatibility?.proficient).toBe(false)
    expect(recommendations.get(dagger.id)?.resolved?.state.compatibility?.proficient).toBe(true)
  })

  it('stamps owned state from the owned loadout', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(
      storedFighter,
      [chainMail, longsword, dagger],
      {
        choiceSelections: {
          [startingEquipmentChoiceSetId(storedFighter.id)]: ['heavy-armor'],
        },
      },
    )

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedFighter,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(chainMail.id)?.resolved?.state.owned).toBe(true)
    expect(recommendations.get(longsword.id)?.resolved?.state.owned).toBe(true)
    expect(recommendations.get(dagger.id)?.resolved?.state.owned).toBeUndefined()
  })

  it('projects unmet ability-score requirements from known draft scores only', () => {
    const scored = (str: number | undefined) => {
      const { catalogIndex, proficiencies, draft } = buildContext(storedWizard, [chainMail], {
        abilities: {
          ...createEmptyCharacterBuilderDraft().abilities,
          scores: str === undefined ? { dex: 10 } : { str, dex: 10 },
        },
      })
      return deriveEquipmentRecommendations({
        characterClass: storedWizard,
        catalogIndex,
        proficiencies,
        draft,
      }).get(chainMail.id)?.resolved
    }

    expect(scored(8)?.state.compatibility?.unmetAbilityScoreRequirements).toEqual([
      { ability: 'str', required: 13, actual: 8 },
    ])
    expect(scored(8)?.presentation?.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          discriminator: 'ability-requirement-unmet',
          label: 'Requires STR 13',
        }),
      ]),
    )
    expect(scored(13)?.state.compatibility?.unmetAbilityScoreRequirements).toBeUndefined()
    expect(scored(undefined)?.state.compatibility?.unmetAbilityScoreRequirements).toBeUndefined()
  })

  it('folds fixed tool proficiency into proficient compatibility instead of an essential class tool need', () => {
    const { catalogIndex, proficiencies } = buildContext(rogueClass, [thievesTools, longsword])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: rogueClass,
      catalogIndex,
      proficiencies,
    })

    expect(recommendations.get(thievesTools.id)?.resolved?.state.compatibility).toMatchObject({
      proficient: true,
    })
    expect(
      recommendations.get(thievesTools.id)?.resolved?.state.compatibility?.proficiencySources,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'classFeature', sourceId: rogueClass.id }),
      ]),
    )
    expect(recommendations.get(longsword.id)?.resolved?.state.compatibility?.proficient).toBe(true)
  })

  it('marks authored focus kinds as essential when spellcasting is active', () => {
    const { catalogIndex, proficiencies } = buildContext(storedWizard, [arcaneCrystal, holySymbol])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex,
      proficiencies,
    })

    expect(recommendations.get(arcaneCrystal.id)).toMatchObject({
      tier: 'essential',
      reasons: ['spellcastingFocus'],
    })
    expect(recommendations.get(arcaneCrystal.id)?.resolved?.requirements).toEqual([
      expect.objectContaining({
        requirementId: `${storedWizard.id}:spellcasting-focus`,
        rule: 'anyOf',
        role: 'candidate',
      }),
    ])
    expect(recommendations.get(holySymbol.id)?.tier).toBe('neutral')
  })

  it('drops other focus candidates once one focus is owned', () => {
    const wand = equipmentSchema.parse({
      ...arcaneCrystal,
      id: `${RULESET}:wand`,
      slug: 'wand',
      name: 'Wand',
    })
    const before = buildContext(storedWizard, [arcaneCrystal, wand, dagger])
    const beforeRecommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex: before.catalogIndex,
      proficiencies: before.proficiencies,
      draft: before.draft,
    })
    const beforeItems = resolveEquipmentPickerItems({
      equipment: [arcaneCrystal, wand, dagger],
      proficiencies: before.proficiencies,
      recommendations: beforeRecommendations,
    })
    const beforeOrder = [...beforeItems]
      .sort(compareEquipmentPickerItemsByRecommendation)
      .map((item) => item.equipment.name)

    const owned = buildContext(storedWizard, [arcaneCrystal, wand, dagger], {
      equipment: {
        mode: 'gold',
        purchases: [
          {
            equipmentId: arcaneCrystal.id,
            quantity: 1,
            sourceMode: 'startingGold',
            origin: 'picker',
          },
        ],
        editedSincePackageSelection: false,
      },
    })
    const ownedRecommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex: owned.catalogIndex,
      proficiencies: owned.proficiencies,
      draft: owned.draft,
    })

    expect(ownedRecommendations.get(arcaneCrystal.id)?.tier).not.toBe('essential')
    expect(ownedRecommendations.get(wand.id)?.reasons ?? []).not.toContain('spellcastingFocus')
    expect(ownedRecommendations.get(arcaneCrystal.id)?.resolved?.requirements).toEqual([
      expect.objectContaining({ role: 'satisfier' }),
    ])
    expect(ownedRecommendations.get(wand.id)?.resolved?.requirements).toEqual([
      expect.objectContaining({ optionSatisfies: true, role: 'eligible' }),
    ])
    expect(ownedRecommendations.get(wand.id)?.resolved?.state.compatibility).toMatchObject({
      spellcastingFocusFor: { kind: 'class', id: storedWizard.id },
    })

    const ownedItems = resolveEquipmentPickerItems({
      equipment: [arcaneCrystal, wand, dagger],
      proficiencies: owned.proficiencies,
      recommendations: ownedRecommendations,
    })
    const ownedOrder = [...ownedItems]
      .sort(compareEquipmentPickerItemsByRecommendation)
      .map((item) => item.equipment.name)

    expect(beforeOrder).toEqual(['Crystal', 'Wand', 'Dagger'])
    expect(ownedOrder).toEqual(['Crystal', 'Wand', 'Dagger'])
  })

  it('demotes focus gear to strong while spellcasting is not yet active', () => {
    const laterCaster: ClassStored = {
      ...storedWizard,
      features: storedWizard.features.map((feature) =>
        feature.id === 'spellcasting' ? { ...feature, level: 2 } : feature,
      ),
    }
    const { catalogIndex, proficiencies } = buildContext(laterCaster, [arcaneCrystal])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: laterCaster,
      catalogIndex,
      proficiencies,
      classLevel: 1,
    })

    expect(recommendations.get(arcaneCrystal.id)?.tier).toBe('strong')
  })

  it('infers focus kinds from starting-package grants when spellcasting.focusKinds is absent', () => {
    const inferredCleric: ClassStored = {
      ...storedWizard,
      id: `${RULESET}:cleric`,
      slug: 'cleric',
      name: 'Cleric',
      features: [
        {
          kind: 'spellcasting',
          id: 'spellcasting',
          name: 'Spellcasting',
          level: 1,
        },
      ],
      spellcasting: {
        slotProgressionId: 'half-caster',
        ability: 'wis',
        spellSelection: {
          model: 'prepareFromClassList',
          change: { kind: 'replace', trigger: 'longRest', limit: 1 },
        },
        progression: {
          preparedSpells: { curve: { rows: [{ level: 1, count: 2 }] }, extension: 'carryForward' },
        },
      },
      characterCreation: {
        startingEquipment: {
          choose: 1,
          options: [
            {
              id: 'standard-equipment',
              label: 'Standard Equipment',
              items: [
                {
                  id: 'holy-symbol',
                  kind: 'grant',
                  target: { source: 'equipment', equipmentSlug: 'holy-symbol' },
                  quantity: 1,
                },
              ],
            },
          ],
        },
      },
    }
    const { catalogIndex, proficiencies } = buildContext(inferredCleric, [
      holySymbol,
      arcaneCrystal,
    ])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: inferredCleric,
      catalogIndex,
      proficiencies,
    })

    expect(recommendations.get(holySymbol.id)).toMatchObject({
      tier: 'essential',
      reasons: ['spellcastingFocus'],
    })
    expect(recommendations.get(arcaneCrystal.id)?.tier).toBe('neutral')
  })

  it('applies requiredGear from spellcasting config as essential', () => {
    const { catalogIndex, proficiencies } = buildContext(storedWizard, [spellbook, rope])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex,
      proficiencies,
    })

    expect(recommendations.get(spellbook.id)).toMatchObject({
      tier: 'essential',
      reasons: ['classRequired'],
    })
    expect(recommendations.get(rope.id)?.tier).toBe('neutral')
  })

  it('applies recommendedGear from spellcasting config as strong', () => {
    const wizardWithRecommendedGear: ClassStored = {
      ...storedWizard,
      spellcasting: {
        ...storedWizard.spellcasting!,
        recommendedGear: ['component_pouch'],
      },
    }
    const { catalogIndex, proficiencies } = buildContext(wizardWithRecommendedGear, [
      componentPouch,
      rope,
    ])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: wizardWithRecommendedGear,
      catalogIndex,
      proficiencies,
    })

    expect(recommendations.get(componentPouch.id)).toMatchObject({
      tier: 'strong',
      reasons: ['classSuggested'],
    })
    expect(recommendations.get(rope.id)?.tier).toBe('neutral')
  })

  it('ignores authored rules below their minLevel', () => {
    const gatedWizard: ClassStored = {
      ...storedWizard,
      spellcasting: {
        ...storedWizard.spellcasting!,
        requiredGear: undefined,
      },
      characterCreation: {
        ...storedWizard.characterCreation!,
        equipmentRecommendations: {
          essential: [
            {
              match: { source: 'explicit', equipmentSlugs: ['spellbook'] },
              minLevel: 3,
            },
          ],
        },
      },
    }
    const { catalogIndex, proficiencies } = buildContext(gatedWizard, [spellbook])

    const recommendations = deriveEquipmentRecommendations({
      characterClass: gatedWizard,
      catalogIndex,
      proficiencies,
      classLevel: 1,
    })

    expect(recommendations.get(spellbook.id)?.tier).toBe('neutral')
  })
})

const lute = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:lute`,
  slug: 'lute',
  name: 'Lute',
  description: '',
  cost: { amount: 35, currency: 'gp' },
  weight: { value: 2, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'musical_instrument',
  ability: 'cha',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const flute = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:flute`,
  slug: 'flute',
  name: 'Flute',
  description: '',
  cost: { amount: 2, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'musical_instrument',
  ability: 'cha',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const drum = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:drum`,
  slug: 'drum',
  name: 'Drum',
  description: '',
  cost: { amount: 6, currency: 'gp' },
  weight: { value: 3, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'musical_instrument',
  ability: 'cha',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const viol = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:viol`,
  slug: 'viol',
  name: 'Viol',
  description: '',
  cost: { amount: 30, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'musical_instrument',
  ability: 'cha',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const diceSet = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:dice-set`,
  slug: 'dice-set',
  name: 'Dice Set',
  description: '',
  cost: { amount: 1, currency: 'sp' },
  weight: { value: 0, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'gaming_set',
  ability: 'wis',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const panFlute = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:pan-flute`,
  slug: 'pan-flute',
  name: 'Pan Flute',
  description: '',
  cost: { amount: 12, currency: 'gp' },
  weight: { value: 2, unit: 'lb' },
  kind: 'tool',
  toolCategory: 'musical_instrument',
  ability: 'cha',
  utilizes: [{ description: 'Play', dc: 10 }],
})

const leatherArmor = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:leather-armor`,
  slug: 'leather-armor',
  name: 'Leather Armor',
  description: '',
  cost: { amount: 10, currency: 'gp' },
  weight: { value: 10, unit: 'lb' },
  kind: 'armor',
  category: 'light',
  baseAcOffset: 1,
  stealthDisadvantage: false,
})

const storedBard: ClassStored = {
  ...CONTENT_META,
  id: `${RULESET}:bard`,
  slug: 'bard',
  name: 'Bard',
  primaryAbilities: ['cha'],
  hitDie: 8,
  proficiencies: {
    savingThrows: ['dex', 'cha'],
    armor: { categories: ['light'], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [],
  characterCreation: {
    proficiencies: {
      tools: {
        choices: [
          {
            id: 'class-tools',
            label: 'Musical Instruments',
            choose: 3,
            pool: { source: 'filtered', toolCategories: ['musical_instrument'] },
          },
        ],
      },
    },
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'standard-equipment',
          label: 'Standard Equipment',
          items: [
            {
              id: 'leather-armor',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'leather-armor' },
              quantity: 1,
              equipped: true,
            },
            {
              id: 'dagger',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'dagger' },
              quantity: 2,
            },
            {
              id: 'musical-instrument-choice',
              kind: 'choice',
              choose: 1,
              pool: {
                source: 'filtered',
                equipmentKind: 'tool',
                toolCategory: 'musical_instrument',
              },
            },
          ],
          wealth: { gp: 19 },
        },
        {
          id: 'starting-gold',
          label: 'Starting Gold',
          items: [],
          wealth: { gp: 90 },
        },
      ],
    },
  },
}

const storedMonk: ClassStored = {
  ...CONTENT_META,
  id: `${RULESET}:monk`,
  slug: 'monk',
  name: 'Monk',
  primaryAbilities: ['dex', 'wis'],
  hitDie: 8,
  proficiencies: {
    savingThrows: ['str', 'dex'],
    armor: { categories: [], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [],
  characterCreation: {
    proficiencies: {
      tools: {
        choices: [
          {
            id: 'class-tools',
            label: "Artisan's Tools or Musical Instrument",
            choose: 1,
            pool: { source: 'filtered', toolCategories: ['artisan', 'musical_instrument'] },
          },
        ],
      },
    },
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'standard-equipment',
          label: 'Standard Equipment',
          items: [
            {
              id: 'class-tools-tool',
              kind: 'grant',
              target: { source: 'proficiency_choice', choiceId: 'class-tools' },
              quantity: 1,
            },
          ],
        },
        {
          id: 'starting-gold',
          label: 'Starting Gold',
          items: [],
          wealth: { gp: 50 },
        },
      ],
    },
  },
}

const bardInstruments = [lute, flute, drum, viol, panFlute]
const bardCatalogEquipment = [leatherArmor, dagger, ...bardInstruments]
const bardToolChoiceSetId = buildChoiceSetId('class', storedBard.id, 'class-tools')
const monkToolChoiceSetId = buildChoiceSetId('class', storedMonk.id, 'class-tools')

describe('deriveEquipmentRecommendations proficiency inference', () => {
  it('marks the chosen monk tool proficient after class-tools is answered', () => {
    const { catalogIndex, draft } = buildContext(storedMonk, bardInstruments, {
      choiceSelections: {
        [monkToolChoiceSetId]: [lute.id],
      },
    })
    const choiceSets = resolveClassToolChoiceSets(draft, catalogIndex)
    const proficiencies = assembleCharacterProficiencies(
      draft,
      catalogIndex,
      choiceSets,
      storedMonk,
      builderTestContext,
    )

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedMonk,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets,
    })

    expect(recommendations.get(lute.id)?.resolved?.state.compatibility?.proficient).toBe(true)
    expect(recommendations.get(flute.id)?.resolved?.state.compatibility?.proficient).toBe(false)
  })

  it('counts the monk linked tool pool as starting-equipment candidates', () => {
    const equipment = [...bardInstruments, diceSet]
    const { recommendations } = deriveWithClassToolChoiceSets(storedMonk, equipment)

    for (const instrument of bardInstruments) {
      expect(startingEquipmentBrowseFact(recommendations, instrument.id)).toMatchObject({
        strength: 'compatible',
        specificity: 'narrow_pool',
        source: { kind: 'class', id: storedMonk.id },
      })
    }
    expect(startingEquipmentBrowseFact(recommendations, diceSet.id).strength).toBe('neutral')
    expect(startingEquipmentBrowseFact(recommendations, diceSet.id).specificity).toBeUndefined()
  })

  it('answering class-tools changes proficiency only', () => {
    const equipment = [...bardInstruments, diceSet]
    const unanswered = deriveWithClassToolChoiceSets(storedMonk, equipment)
    const answeredWithLute = deriveWithClassToolChoiceSets(storedMonk, equipment, {
      choiceSelections: { [monkToolChoiceSetId]: [lute.id] },
    })
    const answeredWithFlute = deriveWithClassToolChoiceSets(storedMonk, equipment, {
      choiceSelections: { [monkToolChoiceSetId]: [flute.id] },
    })

    for (const instrument of bardInstruments) {
      const baseline = startingEquipmentBrowseFact(unanswered.recommendations, instrument.id)
      const luteAnswer = startingEquipmentBrowseFact(
        answeredWithLute.recommendations,
        instrument.id,
      )
      const fluteAnswer = startingEquipmentBrowseFact(
        answeredWithFlute.recommendations,
        instrument.id,
      )
      expect(luteAnswer).toMatchObject({
        strength: baseline.strength,
        specificity: baseline.specificity,
        source: baseline.source,
      })
      expect(fluteAnswer).toMatchObject({
        strength: baseline.strength,
        specificity: baseline.specificity,
        source: baseline.source,
      })
      expect(luteAnswer.proficient).toBe(instrument.id === lute.id)
      expect(fluteAnswer.proficient).toBe(instrument.id === flute.id)
    }
  })

  it('keeps monk linked-pool candidates when the package switches to starting gold', () => {
    const equipment = [...bardInstruments]
    const standard = deriveWithClassToolChoiceSets(storedMonk, equipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedMonk.id)]: ['standard-equipment'],
      },
    })
    const gold = deriveWithClassToolChoiceSets(storedMonk, equipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedMonk.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    expect(startingEquipmentBrowseFact(gold.recommendations, lute.id)).toEqual(
      startingEquipmentBrowseFact(standard.recommendations, lute.id),
    )
  })

  it('ranks the chosen monk tool, then the linked pool, ahead of neutral proficient weapons', () => {
    const equipment = [...bardInstruments, diceSet, dagger]
    const { recommendations } = deriveWithClassToolChoiceSets(storedMonk, equipment, {
      choiceSelections: { [monkToolChoiceSetId]: [lute.id] },
    })
    const ordered = [dagger, diceSet, flute, lute]
      .map((row) => rankingItem(row, recommendations.get(row.id)?.resolved))
      .sort((left, right) => compareIntentionalEquipmentRanking(left, right))
      .map((row) => row.equipment.name)

    expect(ordered).toEqual(['Lute', 'Flute', 'Dagger', 'Dice Set'])
  })

  it('does not badge monk linked-pool tools as recommended by class', () => {
    const { recommendations } = deriveWithClassToolChoiceSets(storedMonk, bardInstruments)
    const labels =
      recommendations.get(lute.id)?.resolved?.presentation?.facts.map((fact) => fact.label) ?? []

    expect(labels).not.toContain('Recommended by class')
  })

  it('keeps bard instrument candidates on the equipment choice pool', () => {
    const { catalogIndex } = buildContext(storedBard, bardCatalogEquipment)
    const specificity = listClassStartingEquipmentCandidateSpecificity({
      characterClass: storedBard,
      equipment: catalogIndex.equipment,
    })

    expect(specificity.get(leatherArmor.id)).toBe('exact')
    expect(specificity.get(dagger.id)).toBe('exact')
    for (const instrument of bardInstruments) {
      expect(specificity.get(instrument.id)).toBe('narrow_pool')
    }
  })

  it('sorts the three chosen bard instruments ahead of the rest of the pool', () => {
    const { recommendations } = deriveWithClassToolChoiceSets(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [bardToolChoiceSetId]: [lute.id, flute.id, drum.id],
      },
    })
    const ordered = bardInstruments
      .map((row) => rankingItem(row, recommendations.get(row.id)?.resolved))
      .sort((left, right) => compareIntentionalEquipmentRanking(left, right))
      .map((row) => row.equipment.id)

    expect(ordered.slice(0, 3).sort()).toEqual([drum.id, flute.id, lute.id].sort())
  })

  it('recommends all musical instruments before bard proficiency selection', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment)

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    for (const instrument of bardInstruments) {
      expect(recommendations.get(instrument.id)).toMatchObject({
        tier: 'strong',
        reasons: expect.arrayContaining(['unresolvedToolProficiencyChoice']),
      })
    }
  })

  it('excludes selected instruments from unresolved pool recommendations when partially resolved', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: { [bardToolChoiceSetId]: [lute.id] },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)?.reasons).toEqual(
      expect.arrayContaining(['selectedToolProficiency']),
    )
    expect(recommendations.get(lute.id)?.reasons).not.toContain('unresolvedToolProficiencyChoice')
    expect(recommendations.get(flute.id)?.reasons).toContain('unresolvedToolProficiencyChoice')
  })

  it('marks selected proficiencies and category siblings after bard proficiency resolution', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [bardToolChoiceSetId]: [lute.id, flute.id, drum.id],
      },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)).toMatchObject({
      tier: 'strong',
      reasons: expect.arrayContaining(['selectedToolProficiency']),
    })
    expect(recommendations.get(panFlute.id)).toMatchObject({
      tier: 'compatible',
      reasons: expect.arrayContaining(['classToolCategory']),
    })
  })

  it('keeps bard standard-package fulfillment separate from proficiency recommendations', () => {
    const nestedChoiceSetId = nestedStartingEquipmentChoiceSetId(
      storedBard.id,
      'standard-equipment',
      2,
    )
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedBard.id)]: ['standard-equipment'],
        [bardToolChoiceSetId]: [flute.id, drum.id, viol.id],
        [nestedChoiceSetId]: [lute.id],
      },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)?.reasons).toContain('startingEquipment')
    expect(recommendations.get(lute.id)?.reasons).not.toContain('selectedToolProficiency')
    expect(recommendations.get(flute.id)?.reasons).toContain('selectedToolProficiency')
    expect(recommendations.get(panFlute.id)?.reasons).toContain('classToolCategory')
    expect(recommendations.get(panFlute.id)?.reasons).not.toContain('startingEquipmentChoice')
  })

  it('elevates bard category siblings on gold path when category equipment need remains unfulfilled', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedBard.id)]: ['starting-gold'],
        [bardToolChoiceSetId]: [lute.id, flute.id, drum.id],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(panFlute.id)).toMatchObject({
      tier: 'strong',
      reasons: expect.arrayContaining(['classToolCategory']),
    })
  })

  it('does not add persistent category siblings for monk single-choice pools after resolution', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedMonk, bardInstruments, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedMonk.id)]: ['standard-equipment'],
        [monkToolChoiceSetId]: [lute.id],
      },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedMonk,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)?.reasons).toContain('selectedToolProficiency')
    expect(recommendations.get(flute.id)?.reasons).not.toContain('classToolCategory')
    expect(recommendations.get(flute.id)?.reasons).not.toContain('startingEquipmentChoice')
  })

  it('recommends monk pool members while proficiency choice is unresolved', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedMonk, bardInstruments, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedMonk.id)]: ['standard-equipment'],
      },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedMonk,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)).toMatchObject({
      tier: 'strong',
      reasons: expect.arrayContaining(['unresolvedToolProficiencyChoice']),
    })
  })

  it('adds starting-equipment shopping guidance on gold path', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedBard.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)?.reasons).toEqual(
      expect.arrayContaining(['unresolvedToolProficiencyChoice', 'startingEquipmentChoice']),
    )
    expect(recommendations.get(leatherArmor.id)).toMatchObject({
      tier: 'strong',
      reasons: expect.arrayContaining(['availableInStartingOption']),
    })
    expect(recommendations.get(dagger.id)).toMatchObject({
      tier: 'strong',
      reasons: expect.arrayContaining(['availableInStartingOption']),
    })
  })

  it('keeps no-package-selected fixed grants at compatible tier', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment)

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(leatherArmor.id)).toMatchObject({
      tier: 'compatible',
      reasons: expect.arrayContaining(['availableInStartingOption']),
    })
    expect(recommendations.get(leatherArmor.id)?.reasons).not.toContain('startingEquipmentChoice')
  })

  it('does not duplicate monk linked grants as fixed package guidance on gold path', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedMonk, bardInstruments, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedMonk.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedMonk,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)?.reasons).toContain('unresolvedToolProficiencyChoice')
    expect(recommendations.get(lute.id)?.reasons).not.toContain('availableInStartingOption')
  })

  it('assigns exact specificity to bard gold-path grants and pool specificity to unresolved instruments', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedBard.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(leatherArmor.id)).toMatchObject({
      tier: 'strong',
      specificity: 'exact',
      reasons: expect.arrayContaining(['availableInStartingOption']),
    })
    expect(recommendations.get(dagger.id)).toMatchObject({
      tier: 'strong',
      specificity: 'exact',
    })
    expect(recommendations.get(lute.id)).toMatchObject({
      tier: 'strong',
      specificity: 'narrow_pool',
      reasons: expect.arrayContaining(['unresolvedToolProficiencyChoice']),
    })
    expect(recommendations.get(flute.id)?.specificity).toBe('narrow_pool')
  })

  it('keeps selected tool proficiencies at exact specificity', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [bardToolChoiceSetId]: [lute.id],
      },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })

    expect(recommendations.get(lute.id)).toMatchObject({
      tier: 'strong',
      specificity: 'exact',
      reasons: expect.arrayContaining(['selectedToolProficiency']),
    })
  })

  it('sorts bard gold-path leather armor before lute in picker browse order', () => {
    const { catalogIndex, proficiencies, draft } = buildContext(storedBard, bardCatalogEquipment, {
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedBard.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      draft,
      choiceSets: [],
    })
    const items = resolveEquipmentPickerItems({
      equipment: bardCatalogEquipment,
      proficiencies,
      recommendations,
    })
    const sorted = [...items].sort(compareEquipmentPickerItemsByRecommendation)
    const leatherIndex = sorted.findIndex((item) => item.equipment.id === leatherArmor.id)
    const luteIndex = sorted.findIndex((item) => item.equipment.id === lute.id)

    expect(leatherIndex).toBeGreaterThanOrEqual(0)
    expect(luteIndex).toBeGreaterThanOrEqual(0)
    expect(leatherIndex).toBeLessThan(luteIndex)
  })

  it('records role equipment preferences as strong role signals without a new reason', () => {
    const { catalogIndex, proficiencies } = buildContext(storedBard, [lute])
    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedBard,
      catalogIndex,
      proficiencies,
      recommendationContext: {
        roleId: 'guard',
        roleEquipmentPreferenceSlugs: ['lute'],
        userEquipmentPreferenceSlugs: ['lute'],
      },
    })
    const signals = recommendations.get(lute.id)?.resolved?.recommendation.signals ?? []
    expect(signals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          strength: 'strong',
          basis: 'preference',
          source: { kind: 'role', id: 'guard' },
        }),
        expect.objectContaining({
          strength: 'strong',
          basis: 'preference',
          source: { kind: 'user' },
        }),
      ]),
    )
    expect(recommendations.get(lute.id)?.resolved?.recommendation.strength).toBe('strong')
    expect(recommendations.get(lute.id)?.reasons).not.toContain('roleSuggested')
  })
})

describe('resolveEquipmentPickerItems', () => {
  it('attaches recommendations and derives isRecommended from tier membership', () => {
    const { catalogIndex, proficiencies } = buildContext(storedWizard, [
      chainMail,
      longsword,
      dagger,
    ])
    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex,
      proficiencies,
    })

    const items = resolveEquipmentPickerItems({
      equipment: [chainMail, longsword, dagger],
      proficiencies,
      recommendations,
      budget: {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 0, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 10, pp: 0 },
      },
    })

    const chainMailItem = items.find((item) => item.equipment.id === chainMail.id)!
    expect(chainMailItem.state.isAvailable).toBe(true)
    expect(chainMailItem.state.isProficient).toBe(false)
    expect(chainMailItem.state.purchaseAvailability.status).toBe('unaffordable')
    expect(chainMailItem.state.resolved?.purchaseAvailability?.status).toBe('unaffordable')
    expect(chainMailItem.state.isWithinRemainingBudget).toBe(false)
    expect(chainMailItem.state.isRecommended).toBe(false)
    expect(chainMailItem.state.recommendation.tier).toBe('neutral')
    expect(chainMailItem.state.resolved?.state.compatibility?.proficient).toBe(false)

    const daggerItem = items.find((item) => item.equipment.id === dagger.id)!
    expect(daggerItem.state.isRecommended).toBe(false)
    expect(daggerItem.state.evidence ?? []).toEqual([])
    expect(daggerItem.state.resolved?.state.compatibility?.proficient).toBe(true)
  })

  it('excludes vehicle and service rows from picker results', () => {
    const rowboat = equipmentSchema.parse({
      ...CONTENT_META,
      id: `${RULESET}:rowboat`,
      slug: 'rowboat',
      name: 'Rowboat',
      description: '',
      cost: { amount: 50, currency: 'gp' },
      kind: 'vehicle',
      vehicleCategory: 'water',
      speed: { value: 1.5, unit: 'mph' },
    })
    const skilledHireling = equipmentSchema.parse({
      ...CONTENT_META,
      id: `${RULESET}:skilled-hireling`,
      slug: 'skilled-hireling',
      name: 'Skilled Hireling',
      description: '',
      cost: { amount: 2, currency: 'gp' },
      kind: 'service',
      serviceCategory: 'hireling',
      duration: { value: 1, unit: 'day' },
    })

    const { catalogIndex, proficiencies } = buildContext(storedWizard, [
      longsword,
      rowboat,
      skilledHireling,
    ])
    const recommendations = deriveEquipmentRecommendations({
      characterClass: storedWizard,
      catalogIndex,
      proficiencies,
    })

    const items = resolveEquipmentPickerItems({
      equipment: [longsword, rowboat, skilledHireling],
      proficiencies,
      recommendations,
    })

    expect(items.map((item) => item.equipment.name)).toEqual(['Longsword'])
  })
})
