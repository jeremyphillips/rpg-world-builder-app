import { describe, expect, it } from 'vitest'
import {
  assembleCharacterFeats,
  assembleFeatGrantedSpells,
  assembleFeatSkilledProficiencyEntries,
  buildCharacterPreviewFromResolution,
  createEmptyCharacterBuilderDraft,
  deriveCharacterProfile,
  finalizePcCharacterBuild,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveBuilderAbilityScoreBreakdown,
  resolveCharacterBuild,
  resolveCharacterCreationPatch,
  validateCharacterBuild,
  resolveSpellStepModel,
  resolveSpellsStepSpellcastingProfile,
  type CharacterBuildCatalog,
  type CharacterBuildContext,
} from '@rpg/contracts'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../contracts/src/rpg/primitives/proficiency/character-creation-proficiency-rules'
import { collectActiveCharacterGrants } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/grants/collect-active-character-grants'
import { resolveFeatSelectionChoiceSetId } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/grants/feat-selection-choice-set-id'
import {
  builderTestLanguages,
  builderTestRules,
  createCharacterBuildContext,
  startingWealthSeed,
} from '../../../contracts/src/rpg/runtime/character-builder/__tests__/fixtures/test-fixtures'

import { loadSeedClasses } from '../classes'
import { loadSeedFeats } from '../feats'
import { loadSeedSpecies } from '../species'
import { loadSeedSpells } from '../spells'
import { loadSeedSkillProficiencies } from '../skill-proficiencies'
import { isClassSpellcastingChoiceSet } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/spellcasting/resolve-spell-choice-counter-verb'

const RULESET = 'srd-cc-5.2.1'

function seedCatalog(): CharacterBuildCatalog {
  return {
    species: loadSeedSpecies(RULESET),
    classes: loadSeedClasses(RULESET),
    subclasses: [],
    spells: loadSeedSpells(RULESET),
    equipment: [],
    skillProficiencies: loadSeedSkillProficiencies(RULESET),
    organizations: [],
    feats: loadSeedFeats(RULESET),
    languages: [...builderTestLanguages],
  }
}

function seedContext(): CharacterBuildContext {
  const catalog = seedCatalog()
  return createCharacterBuildContext({
    catalog,
    characterCreationRules: {
      ...builderTestRules,
      ...resolveCharacterCreationPatch(undefined, startingWealthSeed),
    },
  })
}

describe('feat effects production boundaries', () => {
  it('mounts the Spells step for Magic Initiate on a non-caster', () => {
    const context = seedContext()
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const human = context.catalog.species.find((row) => row.slug === 'human')!
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const magicInitiateId = `${RULESET}:magic-initiate`
    const originFeatSetId = `species:${human.id}:trait:versatile:grant:origin-feat`

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: fighter.id, level: 1 },
      abilities: {
        scores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 },
      },
      choiceSelections: {
        [originFeatSetId]: [magicInitiateId],
      },
      featConfigurations: {},
    }

    const originOccurrence = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    }).find((row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile')!
    const configuredDraft = {
      ...draft,
      featConfigurations: {
        [originOccurrence.key]: {
          kind: 'magicInitiate' as const,
          list: 'wizard' as const,
          castingAbility: 'int' as const,
        },
      },
    }

    const profile = resolveSpellsStepSpellcastingProfile(configuredDraft, context)
    expect(profile).not.toBeNull()
    expect(profile?.ability).toBe('int')

    const resolution = resolveCharacterBuild(configuredDraft, context)
    expect(resolution.choices.status).toBe('ready')
    if (resolution.choices.status !== 'ready') return

    const preview = buildCharacterPreviewFromResolution(resolution)
    const model = resolveSpellStepModel({
      draft: configuredDraft,
      context,
      preview,
      profile: profile!,
      choiceSets: resolution.choices.choiceSets,
    })

    expect(model.cantripsSection).not.toBeNull()
    expect(model.summaryRows.find((row) => row.id === 'save-dc')?.value).toBe('13')
  })

  it('merges Skilled feat proficiency picks under the combined grant budget', () => {
    const context = seedContext()
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const skilledId = `${RULESET}:skilled`

    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 4 },
      abilities: {
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const asiOccurrence = collectActiveCharacterGrants({
      draft: baseDraft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    }).find(
      (row) =>
        row.grant.kind === 'featChoice' &&
        row.grant.id === 'general-feat' &&
        row.sources[0]?.grantId === 'ability-score-improvement-4',
    )!
    const featChoiceSetId = resolveFeatSelectionChoiceSetId(baseDraft, asiOccurrence, catalogIndex)!

    const draft = {
      ...baseDraft,
      choiceSelections: {
        [featChoiceSetId]: [skilledId],
      },
      featConfigurations: {
        [asiOccurrence.key]: {
          kind: 'simple' as const,
        },
      },
    }

    const resolution = resolveCharacterBuild(draft, context)
    expect(resolution.choices.status).toBe('ready')
    if (resolution.choices.status !== 'ready') return

    const skilledChoiceSets = resolution.choices.choiceSets.filter((choiceSet) =>
      choiceSet.id.includes(':skilled-proficiencies'),
    )
    expect(skilledChoiceSets.length).toBeGreaterThan(0)

    const withSkills = {
      ...draft,
      choiceSelections: {
        ...draft.choiceSelections,
        [skilledChoiceSets[0]!.id]: skilledChoiceSets[0]!.options
          .slice(0, skilledChoiceSets[0]!.max)
          .map((option) => option.id),
      },
    }
    const resolutionWithSkills = resolveCharacterBuild(withSkills, context)
    expect(resolutionWithSkills.choices.status).toBe('ready')
    if (resolutionWithSkills.choices.status !== 'ready') return

    const { skills, tools } = assembleFeatSkilledProficiencyEntries(
      withSkills,
      catalogIndex,
      resolutionWithSkills.choices.choiceSets,
    )
    expect(skills.length + tools.length).toBe(skilledChoiceSets[0]!.max)
  })

  it('finalizes repeated feat occurrences with separate configuration', () => {
    const context = seedContext()
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const skilledId = `${RULESET}:skilled`
    const asiFeatId = `${RULESET}:ability-score-improvement`

    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 8 },
      abilities: {
        method: 'manual' as const,
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const asiOccurrences = collectActiveCharacterGrants({
      draft: baseDraft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    }).filter((row) => row.grant.kind === 'featChoice' && row.grant.id === 'general-feat')
    const asi4 = asiOccurrences.find(
      (row) => row.sources[0]?.grantId === 'ability-score-improvement-4',
    )!
    const asi8 = asiOccurrences.find(
      (row) => row.sources[0]?.grantId === 'ability-score-improvement-8',
    )!
    const choice4 = resolveFeatSelectionChoiceSetId(baseDraft, asi4, catalogIndex)!
    const choice8 = resolveFeatSelectionChoiceSetId(baseDraft, asi8, catalogIndex)!

    const draft = {
      ...baseDraft,
      choiceSelections: {
        [choice4]: [skilledId],
        [choice8]: [asiFeatId],
      },
      featConfigurations: {
        [asi4.key]: { kind: 'simple' as const },
        [asi8.key]: {
          kind: 'abilityScoreImprovement' as const,
          mode: 'plus2' as const,
          abilities: ['str'] as ('str' | 'dex' | 'con' | 'int' | 'wis' | 'cha')[],
        },
      },
    }

    const feats = assembleCharacterFeats(draft, catalogIndex, context)
    expect(feats).toHaveLength(2)
    expect(feats.map((row) => row.featId).sort()).toEqual([asiFeatId, skilledId].sort())
    expect(feats.every((row) => row.occurrenceKey)).toBe(true)
  })

  it('persists Magic Initiate castingAbility on assembled feat spells', () => {
    const context = seedContext()
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const human = context.catalog.species.find((row) => row.slug === 'human')!
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const magicInitiateId = `${RULESET}:magic-initiate`
    const originFeatSetId = `species:${human.id}:trait:versatile:grant:origin-feat`

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: fighter.id, level: 1 },
      abilities: {
        scores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 },
      },
      choiceSelections: {
        [originFeatSetId]: [magicInitiateId],
      },
      featConfigurations: {},
    }

    const originOccurrence = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    }).find((row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile')!
    const configuredDraft = {
      ...draft,
      featConfigurations: {
        [originOccurrence.key]: {
          kind: 'magicInitiate' as const,
          list: 'wizard' as const,
          castingAbility: 'int' as const,
        },
      },
    }

    const resolution = resolveCharacterBuild(configuredDraft, context)
    expect(resolution.choices.status).toBe('ready')
    if (resolution.choices.status !== 'ready') return

    const cantripSet = resolution.choices.choiceSets.find(
      (choiceSet) =>
        choiceSet.choiceType === 'cantrip' && choiceSet.id.includes(':magic-initiate:cantrips'),
    )!
    const withCantrip = {
      ...configuredDraft,
      choiceSelections: {
        ...configuredDraft.choiceSelections,
        [cantripSet.id]: [cantripSet.options[0]!.id],
      },
    }

    const entries = assembleFeatGrantedSpells(
      withCantrip,
      resolution.choices.choiceSets,
      catalogIndex,
      context,
    )
    expect(entries[0]?.castingAbility).toBe('int')
    expect(entries[0]?.collections).toEqual([{ kind: 'cantrips' }])
  })

  it('does not double-apply feat ability bonuses on finalize and persisted derivation', () => {
    const context = seedContext()
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const dwarf = context.catalog.species.find((row) => row.slug === 'dwarf')!
    const grapplerId = `${RULESET}:grappler`
    const defenseId = `${RULESET}:defense`

    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: {
        name: 'Verna',
        alignment: 'ng' as const,
        gender: 'female' as const,
        narrative: { backstory: 'Fixture character.' },
      },
      species: { speciesId: dwarf!.id },
      class: { classId: fighter.id, level: 4 },
      abilities: {
        method: 'manual' as const,
        scores: { str: 13, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const cohort = collectActiveCharacterGrants({
      draft: baseDraft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    })
    const asiOccurrence = cohort.find(
      (row) =>
        row.grant.kind === 'featChoice' &&
        row.sources[0]?.grantId === 'ability-score-improvement-4',
    )!
    const fightingStyleOccurrence = cohort.find(
      (row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'fighting-style',
    )!
    const asiChoiceSetId = resolveFeatSelectionChoiceSetId(baseDraft, asiOccurrence, catalogIndex)!
    const fightingStyleChoiceSetId = resolveFeatSelectionChoiceSetId(
      baseDraft,
      fightingStyleOccurrence,
      catalogIndex,
    )!
    const resolution = resolveCharacterBuild(baseDraft, context)
    if (resolution.choices.status !== 'ready') throw new Error('expected ready resolution')
    const choiceSets = resolutionChoiceSets(resolution)!
    const classSkillsChoiceSet = choiceSets.find((choiceSet) =>
      choiceSet.id.includes(':class-skills'),
    )!
    const startingEquipmentChoiceSet = choiceSets.find((choiceSet) =>
      choiceSet.id.includes(':starting-equipment'),
    )!

    const draft = {
      ...baseDraft,
      choiceSelections: {
        [classSkillsChoiceSet.id]: classSkillsChoiceSet.options
          .slice(0, classSkillsChoiceSet.max)
          .map((option) => option.id),
        [`ruleset:${RULESET}:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
        [fightingStyleChoiceSetId]: [defenseId],
        [asiChoiceSetId]: [grapplerId],
        [startingEquipmentChoiceSet.id]: [startingEquipmentChoiceSet.options[0]!.id],
      },
      featConfigurations: {
        [fightingStyleOccurrence.key]: { kind: 'simple' as const },
        [asiOccurrence.key]: { kind: 'grappler' as const, ability: 'str' as const },
      },
    }

    const breakdown = resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context)
    expect(breakdown.effective.str).toBe(14)

    const finalResolution = resolveCharacterBuild(draft, context)
    const validation = validateCharacterBuild(draft, context, 'finalSubmit', {
      resolution: finalResolution,
    })
    expect(validation.issues).toEqual([])

    const input = finalizePcCharacterBuild(draft, context)
    expect(input.abilityScores.str).toBe(14)

    const preview = buildCharacterPreviewFromResolution(resolveCharacterBuild(draft, context))
    expect(preview.abilityScores.str?.score).toBe(14)

    const derivedFromPersisted = deriveCharacterProfile({
      level: 4,
      armorClassRules: context.characterCreationRules.armorClass,
      abilityScores: input.abilityScores,
      characterClass: fighter,
      proficiencies: input.proficiencies,
      skillProficiencies: [...catalogIndex.skillProficiencies.values()],
    })
    expect(derivedFromPersisted.abilityScores.str?.score).toBe(14)
    expect(derivedFromPersisted.abilityScores.str?.modifier).toBe(2)
  })

  it('keeps feat-granted spell choices off class slot counters', () => {
    const context = seedContext()
    const paladin = context.catalog.classes.find((row) => row.slug === 'paladin')!
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: paladin.id, level: 2 },
      abilities: {
        scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 14 },
      },
    }

    const resolution = resolveCharacterBuild(draft, context)
    expect(resolution.choices.status).toBe('ready')
    if (resolution.choices.status !== 'ready') return

    const featSpellSets = resolution.choices.choiceSets.filter(
      (choiceSet) =>
        (choiceSet.choiceType === 'cantrip' || choiceSet.choiceType === 'spell') &&
        !isClassSpellcastingChoiceSet(choiceSet),
    )

    expect(featSpellSets.length).toBe(0)
  })
})
