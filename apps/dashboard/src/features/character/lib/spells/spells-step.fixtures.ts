import {
  collectActiveCharacterGrants,
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveCharacterBuild,
  SPELLCASTING_GRANTING_FEATURE_ID,
  spellcastingGrantingFeatureDefaultName,
  type CharacterBuildContext,
  type CharacterBuildResolution,
  type Spell,
  type StandaloneBuildContext,
} from '@rpg/contracts'

import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { loadSeedSpecies } from '@rpg/catalog/species'
import { loadSeedSpells } from '@rpg/catalog/spells'

import { pickSkillProficiency, pickSpecies } from '@/test/fixtures/pick'
import { makeClassStored } from '@/test/fixtures/factories/additional/class-stored'
import { makeSpell } from '@/test/fixtures/factories/spell'

import { createPopulatedStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'
import { createStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'

const SRD_RULESET = 'srd-cc-5.2.1'

export const spellsStepFighterClass = makeClassStored({
  slug: 'fighter',
  name: 'Fighter',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: ['light', 'medium'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 1, from: ['athletics'] }],
      },
    },
  },
  features: [],
})

export const spellsStepWizardClass = makeClassStored({
  slug: 'fixture-wizard',
  name: 'Wizard',
  primaryAbilities: ['int'],
  hitDie: 6,
  proficiencies: {
    savingThrows: ['int', 'wis'],
    armor: { categories: [], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 1, from: ['athletics'] }],
      },
    },
  },
  features: [
    {
      kind: 'spellcasting',
      id: SPELLCASTING_GRANTING_FEATURE_ID,
      name: spellcastingGrantingFeatureDefaultName({ slotProgressionId: 'full-caster' }),
      level: 1,
    },
  ],
  spellcasting: {
    slotProgressionId: 'full-caster',
    ability: 'int',
    spellSelection: {
      model: 'prepareFromLearnedCollection',
      collection: 'spellbook',
      acquisition: { curve: { rows: [{ level: 1, count: 6 }] }, extension: 'zero' },
      change: { kind: 'replace', trigger: 'longRest', limit: 'all' },
    },
    cantripSelection: {
      change: { kind: 'replace', trigger: 'longRest', limit: 1 },
    },
    progression: {
      cantrips: {
        curve: { rows: [{ level: 1, count: 3 }] },
        extension: 'carryForward',
      },
      preparedSpells: {
        curve: { rows: [{ level: 1, count: 4 }] },
        extension: 'carryForward',
      },
    },
  },
})

function spell(slug: string, level: number, name: string): Spell {
  return makeSpell({
    slug,
    name,
    level,
    classIds: ['fixture-wizard'],
    description: '<p>Test spell.</p>',
  })
}

export const spellsStepWizardCantrips = [
  spell('arcane-bolt', 0, 'Arcane Bolt'),
  spell('mage-hand', 0, 'Mage Hand'),
  spell('prestidigitation', 0, 'Prestidigitation'),
  spell('ray-of-frost', 0, 'Ray of Frost'),
]

export const spellsStepWizardSpells = [
  spell('burning-hands', 1, 'Burning Hands'),
  spell('detect-magic', 1, 'Detect Magic'),
  spell('magic-missile', 1, 'Magic Missile'),
  spell('shield', 1, 'Shield'),
]

export const spellsStepDwarfSpecies = pickSpecies('dwarf')

export const spellsStepAthleticsSkill = pickSkillProficiency('athletics')

export function createSpellsStepContextFixture(
  overrides: Partial<StandaloneBuildContext> = {},
): CharacterBuildContext {
  return createStandaloneBuilderContextFixture({
    catalog: {
      species: [spellsStepDwarfSpecies],
      classes: [spellsStepFighterClass, spellsStepWizardClass],
      spells: [...spellsStepWizardCantrips, ...spellsStepWizardSpells],
      equipment: [],
      skillProficiencies: [spellsStepAthleticsSkill],
      organizations: [],
      feats: [],
      languages: [],
    },
    ...overrides,
  })
}

/** Human fighter with configured Magic Initiate — supplemental Spells step for a non-caster. */
export function createSpellsStepMagicInitiateFighterFixture(): {
  context: CharacterBuildContext
  resolution: CharacterBuildResolution
} {
  const context = createPopulatedStandaloneBuilderContextFixture({
    catalog: {
      species: loadSeedSpecies(SRD_RULESET),
      classes: loadSeedClasses(SRD_RULESET),
      subclasses: [],
      spells: loadSeedSpells(SRD_RULESET),
      equipment: [],
      skillProficiencies: [],
      organizations: [],
      feats: loadSeedFeats(SRD_RULESET),
      languages: [],
    },
  })
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const human = catalogIndex.species.get(`${SRD_RULESET}:human`)
  const fighter = catalogIndex.classes.get(`${SRD_RULESET}:fighter`)
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    species: { speciesId: human?.id },
    class: { classId: fighter?.id, level: 1 },
    abilities: {
      method: 'manual' as const,
      scores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 },
    },
  }
  const resolution = resolveCharacterBuild(draft, context)
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const originChoiceSet = choiceSets.find((set) => set.label?.toLowerCase().includes('origin'))
  const originOccurrence = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass: fighter,
    buildContext: context,
  }).find((row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile')

  if (!originChoiceSet || !originOccurrence) {
    return { context, resolution }
  }

  const configuredDraft = {
    ...draft,
    choiceSelections: {
      [originChoiceSet.id]: [`${SRD_RULESET}:magic-initiate`],
    },
    featConfigurations: {
      [originOccurrence.key]: {
        kind: 'magicInitiate' as const,
        list: 'wizard' as const,
        castingAbility: 'int' as const,
      },
    },
  }

  return {
    context,
    resolution: resolveCharacterBuild(configuredDraft, context),
  }
}
