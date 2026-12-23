import { describe, expect, it } from 'vitest'

import { equipmentSchema } from '../../../../content/equipment'
import type { ClassStored } from '../../../../content/classes/class'
import type { Species } from '../../../../content/species'
import type { SkillProficiency } from '../../../../content/skill-proficiency'
import { finalizeNpcCharacterBuild } from '../../finalize/finalize-npc'
import type { CharacterBuildContext } from '../../context'
import { buildChoiceSetId } from '../../choice-set'
import { resolveChoiceSetStatus } from '../../resolution/choice-set-status'
import {
  athleticsSkill as spellcastingAthleticsSkill,
  spellcastingTestContext,
  wizardClass,
} from '../../__tests__/fixtures/spellcasting-test-fixtures'
import {
  createCampaignNpcBuildContext,
  createCharacterBuildContext,
  dwarfSpecies,
  storedFighter,
} from '../../__tests__/fixtures/test-fixtures'

import type { AutomaticNpcBuildSeed } from '../automatic-npc-build-seed'
import { resolveAutomaticNpcBuild } from '../resolve-automatic-npc-build'
import { resolveAutomaticChoiceSelections } from '../resolve-automatic-choice-selections'

const RULESET = 'srd-cc-5.2.1' as const

const acrobaticsSkill = {
  ...spellcastingAthleticsSkill,
  id: `${RULESET}:acrobatics`,
  slug: 'acrobatics',
  name: 'Acrobatics',
  ability: 'dex',
} as const satisfies SkillProficiency

const athleticsSkill = {
  ...spellcastingAthleticsSkill,
  id: `${RULESET}:athletics`,
} as const satisfies SkillProficiency

/** Fighter variant with enough skill options and a starting-equipment package. */
const automaticFighter: ClassStored = {
  ...storedFighter,
  id: `${RULESET}:auto-fighter`,
  slug: 'auto-fighter',
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 2, from: ['athletics', 'acrobatics'] }],
      },
    },
    startingEquipment: {
      choose: 1,
      options: [
        { id: 'standard-kit', label: 'Standard Kit', items: [], wealth: { gp: 9 } },
        { id: 'starting-gold', label: 'Starting Gold', items: [], wealth: { gp: 50 } },
      ],
    },
  },
}

const elfSpecies = {
  ...dwarfSpecies,
  id: `${RULESET}:auto-elf`,
  slug: 'auto-elf',
  name: 'Elf',
  heritage: {
    id: 'elven-lineage',
    name: 'Elven Lineage',
    choose: 1,
    options: [
      { kind: 'custom' as const, id: 'high-elf', name: 'High Elf' },
      { kind: 'custom' as const, id: 'wood-elf', name: 'Wood Elf' },
    ],
  },
} as const satisfies Species

const featChoiceSpecies = {
  ...dwarfSpecies,
  id: `${RULESET}:auto-human`,
  slug: 'auto-human',
  name: 'Human',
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
} as const satisfies Species

function automaticTestContext(
  overrides: Partial<CharacterBuildContext> = {},
): CharacterBuildContext {
  const base = createCharacterBuildContext(overrides)
  return {
    ...base,
    catalog: {
      ...base.catalog,
      species: [dwarfSpecies, elfSpecies, featChoiceSpecies],
      classes: [automaticFighter, storedFighter],
      skillProficiencies: [athleticsSkill, acrobaticsSkill],
      ...overrides.catalog,
    },
  }
}

function fighterSeed(overrides: Partial<AutomaticNpcBuildSeed> = {}): AutomaticNpcBuildSeed {
  return {
    name: 'Guard Captain',
    speciesId: dwarfSpecies.id,
    classId: automaticFighter.id,
    level: 1,
    alignment: 'ln',
    gender: 'male',
    ...overrides,
  }
}

describe('resolveAutomaticNpcBuild', () => {
  it('keeps preseeded allowance selections ahead of preference order', () => {
    const context = automaticTestContext()
    const choiceSetId = buildChoiceSetId('class', automaticFighter.id, 'class-skills')
    const selectedIds = [`${RULESET}:acrobatics`, `${RULESET}:athletics`]
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed(),
      context,
      preferences: {
        skills: [
          { id: 'athletics', sources: [] },
          { id: 'acrobatics', sources: [] },
        ],
      },
      allowanceSelections: { [choiceSetId]: selectedIds },
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.choiceSelections[choiceSetId]).toEqual(selectedIds)
  })

  it('completes a fighter build with deterministic first-eligible selections', () => {
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({ seed: fighterSeed(), context })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.draft.identity).toEqual({
      name: 'Guard Captain',
      alignment: 'ln',
      gender: 'male',
    })
    expect(result.draft.species).toEqual({ speciesId: dwarfSpecies.id })
    expect(result.draft.class).toEqual({ classId: automaticFighter.id, level: 1 })

    // Standard array assigned by class priority: str primary receives the highest score.
    expect(result.draft.abilities).toEqual({
      method: 'standard-array',
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    })

    // First eligible skills in authored order.
    expect(
      result.draft.choiceSelections[buildChoiceSetId('class', automaticFighter.id, 'class-skills')],
    ).toEqual([athleticsSkill.id, acrobaticsSkill.id])

    // First starting-equipment package in authored order.
    expect(
      result.draft.choiceSelections[
        buildChoiceSetId('class', automaticFighter.id, 'starting-equipment')
      ],
    ).toEqual(['standard-kit'])

    // Every required ChoiceSet is satisfied.
    for (const choiceSet of result.resolvedChoiceSets) {
      if (!choiceSet.required) continue
      expect(
        resolveChoiceSetStatus(choiceSet, result.draft.choiceSelections[choiceSet.id] ?? [])
          .quotaMet,
      ).toBe(true)
    }
  })

  it('produces a draft that passes canonical finalization', () => {
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({ seed: fighterSeed(), context })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    const input = finalizeNpcCharacterBuild(result.draft, context)

    expect(input).toMatchObject({
      name: 'Guard Captain',
      alignment: 'ln',
      classes: [{ classId: automaticFighter.id, level: 1 }],
      species: { id: dwarfSpecies.id },
    })
  })

  it('is deterministic — same seed and content produce deep-equal drafts', () => {
    const context = automaticTestContext()
    const first = resolveAutomaticNpcBuild({ seed: fighterSeed(), context })
    const second = resolveAutomaticNpcBuild({ seed: fighterSeed(), context })

    expect(first.ok).toBe(true)
    expect(second).toEqual(first)
  })

  it('leaves optional species heritage unset for NPC automatic builds', () => {
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ speciesId: elfSpecies.id }),
      context,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(
      result.draft.choiceSelections[buildChoiceSetId('species', elfSpecies.id, 'heritage')],
    ).toBeUndefined()
    expect(result.draft.species).toEqual({ speciesId: elfSpecies.id, heritageId: undefined })
  })

  it('does not auto-select feat choice sets when resolving automatic selections', () => {
    const context = automaticTestContext()
    const build = resolveAutomaticNpcBuild({
      seed: fighterSeed({ speciesId: featChoiceSpecies.id }),
      context,
    })
    expect(build.ok).toBe(true)
    if (!build.ok) return

    const auto = resolveAutomaticChoiceSelections({ draft: build.draft, context })
    expect(auto.ok).toBe(true)
    if (!auto.ok) return

    const featSets = auto.resolvedChoiceSets.filter((set) => set.choiceType === 'feat')
    expect(featSets.length).toBeGreaterThan(0)
    for (const choiceSet of featSets) {
      expect(auto.draft.choiceSelections[choiceSet.id]).toBeUndefined()
    }
  })

  it('never selects optional choice sets', () => {
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ speciesId: featChoiceSpecies.id }),
      context,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    const optionalSetIds = result.resolvedChoiceSets
      .filter((choiceSet) => !choiceSet.required)
      .map((choiceSet) => choiceSet.id)
    expect(optionalSetIds.length).toBeGreaterThan(0)
    for (const choiceSetId of optionalSetIds) {
      expect(result.draft.choiceSelections[choiceSetId]).toBeUndefined()
    }
  })

  it('resolves required spell selections in canonical (name) order', () => {
    const context: CharacterBuildContext = createCampaignNpcBuildContext({
      catalog: spellcastingTestContext.catalog,
      spellcastingProgression: spellcastingTestContext.spellcastingProgression,
      rulesetId: spellcastingTestContext.rulesetId,
      characterCreationRules: {
        ...spellcastingTestContext.characterCreationRules,
        startingWealth: {
          ...spellcastingTestContext.characterCreationRules.startingWealth,
          tiers: spellcastingTestContext.characterCreationRules.startingWealth.tiers.map(
            (tier) => ({
              ...tier,
              magicItemGrants: [{ rarity: 'common' as const, quantity: 1 }],
            }),
          ),
        },
      },
    })
    const seed = fighterSeed({
      speciesId: `${RULESET}:fixture-dwarf`,
      classId: wizardClass.id,
    })
    const result = resolveAutomaticNpcBuild({ seed, context })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.draft.equipment?.magicItemSelections ?? []).toEqual([])

    // Alphabetical first-eligible; the level-3 spell is not selectable at level 1.
    expect(
      result.draft.choiceSelections[buildChoiceSetId('spellcasting', wizardClass.id, 'cantrips')],
    ).toEqual([`${RULESET}:arcane-bolt`, `${RULESET}:mage-hand`, `${RULESET}:prestidigitation`])
    expect(
      result.draft.choiceSelections[buildChoiceSetId('spellcasting', wizardClass.id, 'spellbook')],
    ).toEqual([
      `${RULESET}:burning-hands`,
      `${RULESET}:charm-person`,
      `${RULESET}:detect-magic`,
      `${RULESET}:magic-missile`,
      `${RULESET}:shield`,
      `${RULESET}:sleep`,
    ])
    expect(
      result.draft.choiceSelections[buildChoiceSetId('spellcasting', wizardClass.id, 'prepared')],
    ).toEqual([
      `${RULESET}:burning-hands`,
      `${RULESET}:charm-person`,
      `${RULESET}:detect-magic`,
      `${RULESET}:magic-missile`,
    ])
  })

  it('ranks class spell recommendations ahead of the canonical fallback', () => {
    const spellcasting = wizardClass.spellcasting
    if (!spellcasting) throw new Error('wizard fixture is missing spellcasting')
    const recommendedWizard = {
      ...wizardClass,
      spellcasting: {
        ...spellcasting,
        recommendations: [
          { target: 'cantrips' as const, classLevel: 1, spellIds: [`${RULESET}:prestidigitation`] },
        ],
      },
    }
    const context: CharacterBuildContext = createCampaignNpcBuildContext({
      catalog: {
        ...spellcastingTestContext.catalog,
        classes: spellcastingTestContext.catalog.classes.map((characterClass) =>
          characterClass.id === wizardClass.id ? recommendedWizard : characterClass,
        ),
      },
      characterCreationRules: spellcastingTestContext.characterCreationRules,
      spellcastingProgression: spellcastingTestContext.spellcastingProgression,
      rulesetId: spellcastingTestContext.rulesetId,
    })
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({
        speciesId: `${RULESET}:fixture-dwarf`,
        classId: wizardClass.id,
      }),
      context,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(
      result.draft.choiceSelections[buildChoiceSetId('spellcasting', wizardClass.id, 'cantrips')],
    ).toEqual([`${RULESET}:prestidigitation`, `${RULESET}:arcane-bolt`, `${RULESET}:mage-hand`])
  })

  it('is insensitive to catalog insertion order (resolver-owned canonical order)', () => {
    const context: CharacterBuildContext = createCampaignNpcBuildContext({
      catalog: spellcastingTestContext.catalog,
      characterCreationRules: spellcastingTestContext.characterCreationRules,
      spellcastingProgression: spellcastingTestContext.spellcastingProgression,
      rulesetId: spellcastingTestContext.rulesetId,
    })
    const reversedContext: CharacterBuildContext = {
      ...context,
      catalog: {
        ...context.catalog,
        spells: [...context.catalog.spells].reverse(),
      },
    }
    const seed = fighterSeed({
      speciesId: `${RULESET}:fixture-dwarf`,
      classId: wizardClass.id,
    })

    const fromOriginal = resolveAutomaticNpcBuild({ seed, context })
    const fromReversed = resolveAutomaticNpcBuild({ seed, context: reversedContext })

    expect(fromOriginal.ok).toBe(true)
    if (!fromOriginal.ok || !fromReversed.ok) return
    expect(fromReversed.draft).toEqual(fromOriginal.draft)
  })

  it('rejects a species id that is not campaign-available', () => {
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ speciesId: 'srd-cc-5.2.1:not-a-species' }),
      context: automaticTestContext(),
    })

    expect(result).toMatchObject({
      ok: false,
      issues: [expect.objectContaining({ code: 'species_not_in_catalog', stepId: 'species' })],
    })
  })

  it('rejects a class id that is not campaign-available', () => {
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ classId: 'srd-cc-5.2.1:not-a-class' }),
      context: automaticTestContext(),
    })

    expect(result).toMatchObject({
      ok: false,
      issues: [expect.objectContaining({ code: 'class_not_in_catalog', stepId: 'class' })],
    })
  })

  it('rejects a level above the campaign maximum', () => {
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ level: 99 }),
      context: automaticTestContext(),
    })

    expect(result).toMatchObject({
      ok: false,
      issues: [expect.objectContaining({ code: 'level_exceeds_campaign_maximum' })],
    })
  })

  it('fails with the existing unsatisfied issue when a required choice set lacks options', () => {
    const impossibleSkillsFighter: ClassStored = {
      ...storedFighter,
      id: 'srd-cc-5.2.1:impossible-skills-fighter',
      slug: 'impossible-skills-fighter',
      name: 'Impossible Skills Fighter',
      characterCreation: {
        ...storedFighter.characterCreation,
        proficiencies: {
          skills: {
            choices: [{ id: 'class-skills', choose: 2, from: ['athletics'] }],
          },
        },
      },
    }
    const baseContext = automaticTestContext()
    const context = {
      ...baseContext,
      catalog: {
        ...baseContext.catalog,
        classes: [automaticFighter, impossibleSkillsFighter],
        skillProficiencies: [athleticsSkill],
      },
    }
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ classId: impossibleSkillsFighter.id }),
      context,
    })

    expect(result).toMatchObject({
      ok: false,
      issues: [
        expect.objectContaining({
          code: 'choice_set_unsatisfied',
          choiceSetId: buildChoiceSetId('class', impossibleSkillsFighter.id, 'class-skills'),
        }),
      ],
    })
  })

  it('continues without starting equipment when the class authors no package options', () => {
    const noPackagesFighter: ClassStored = {
      ...automaticFighter,
      id: `${RULESET}:auto-fighter-bare`,
      slug: 'auto-fighter-bare',
      characterCreation: {
        ...automaticFighter.characterCreation,
        startingEquipment: { choose: 1, options: [] },
      },
    }
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed({ classId: noPackagesFighter.id }),
      context: {
        ...context,
        catalog: { ...context.catalog, classes: [noPackagesFighter] },
      },
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.equipment?.skipped).toBe(true)
  })

  it('resolves required choices unlocked by multi-level progression', () => {
    const context: CharacterBuildContext = createCampaignNpcBuildContext({
      catalog: spellcastingTestContext.catalog,
      characterCreationRules: spellcastingTestContext.characterCreationRules,
      spellcastingProgression: spellcastingTestContext.spellcastingProgression,
      rulesetId: spellcastingTestContext.rulesetId,
    })
    const seed = fighterSeed({
      speciesId: `${RULESET}:fixture-dwarf`,
      classId: wizardClass.id,
      level: 5,
    })
    const result = resolveAutomaticNpcBuild({ seed, context })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    // At level 5, third-level spells become selectable and precede later names alphabetically.
    expect(
      result.draft.choiceSelections[buildChoiceSetId('spellcasting', wizardClass.id, 'prepared')],
    ).toContain(`${RULESET}:fireball`)

    const input = finalizeNpcCharacterBuild(result.draft, context)
    expect(input.classes).toEqual([{ classId: wizardClass.id, level: 5 }])
  })

  it('applies starting equipment grants additively after the package', () => {
    const extraDagger = equipmentSchema.parse({
      id: `${RULESET}:extra-dagger`,
      slug: 'extra-dagger',
      rulesetId: RULESET,
      catalogLayer: 'system',
      status: 'published',
      campaignId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      name: 'Extra Dagger',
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
    })
    const baseContext = automaticTestContext()
    const context = automaticTestContext({
      catalog: {
        ...baseContext.catalog,
        equipment: [...baseContext.catalog.equipment, extraDagger],
      },
    })
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed(),
      context,
      startingEquipmentGrants: [{ equipmentId: extraDagger.id, quantity: 2 }],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.equipment?.grants).toEqual(
      expect.arrayContaining([
        { equipmentId: extraDagger.id, quantity: 2, contribution: 'additional' },
      ]),
    )
  })

  it('sums duplicate starting equipment grant ids', () => {
    const extraDagger = equipmentSchema.parse({
      id: `${RULESET}:extra-dagger`,
      slug: 'extra-dagger',
      rulesetId: RULESET,
      catalogLayer: 'system',
      status: 'published',
      campaignId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      name: 'Extra Dagger',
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
    })
    const baseContext = automaticTestContext()
    const context = automaticTestContext({
      catalog: {
        ...baseContext.catalog,
        equipment: [...baseContext.catalog.equipment, extraDagger],
      },
    })
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed(),
      context,
      startingEquipmentGrants: [
        { equipmentId: extraDagger.id, quantity: 2 },
        { equipmentId: extraDagger.id, quantity: 3 },
      ],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.draft.equipment?.grants).toEqual(
      expect.arrayContaining([
        { equipmentId: extraDagger.id, quantity: 5, contribution: 'additional' },
      ]),
    )
  })

  it('fails when a starting equipment grant id is not playable', () => {
    const context = automaticTestContext()
    const result = resolveAutomaticNpcBuild({
      seed: fighterSeed(),
      context,
      startingEquipmentGrants: [{ equipmentId: `${RULESET}:missing-rope`, quantity: 1 }],
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues[0]?.code).toBe('automatic_constraint_unsatisfiable')
  })

  it('does not top up a pinned partial class skill selection', () => {
    const context = automaticTestContext()
    const choiceSetId = buildChoiceSetId('class', automaticFighter.id, 'class-skills')
    const unpinned = resolveAutomaticNpcBuild({ seed: fighterSeed(), context })
    expect(unpinned.ok).toBe(true)
    if (!unpinned.ok) return
    expect(unpinned.draft.choiceSelections[choiceSetId]).toHaveLength(2)

    const pinned = resolveAutomaticNpcBuild({
      seed: fighterSeed(),
      context,
      allowanceSelections: { [choiceSetId]: [athleticsSkill.id] },
      pinnedChoiceSetIds: [choiceSetId],
    })
    expect(pinned.ok).toBe(true)
    if (!pinned.ok) return
    expect(pinned.draft.choiceSelections[choiceSetId]).toEqual([athleticsSkill.id])
  })
})
