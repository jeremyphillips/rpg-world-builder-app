import {
  DEFAULT_ABILITY_GENERATION_RULES,
  DEFAULT_SYSTEM_RULESET_ID,
  defaultCampaignMechanicsPatch,
  resolveCharacterCreationPatch,
  SPELLCASTING_GRANTING_FEATURE_ID,
  spellcastingGrantingFeatureDefaultName,
  type CharacterBuildContext,
  type Spell,
} from '@rpg/contracts'
import { resolveIndexedCampaignSpellcastingProgressionConfig } from '@rpg/catalog/spellcasting-progressions'
import { getStandardStartingWealthRules } from '@rpg/catalog/starting-wealth'

import { pickSkillProficiency, pickSpecies } from '@/test/fixtures/pick'
import { makeClassStored } from '@/test/fixtures/factories/additional/class-stored'
import { makeSpell } from '@/test/fixtures/factories/spell'

const RULESET = DEFAULT_SYSTEM_RULESET_ID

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
  overrides: Partial<CharacterBuildContext> = {},
): CharacterBuildContext {
  const rulesetId = overrides.rulesetId ?? RULESET

  return {
    channel: 'build',
    surface: 'dashboard',
    characterKind: 'pc',

    rulesScope: { type: 'ruleset', rulesetId },
    ownershipTarget: { type: 'user' },
    rulesetId,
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
    characterCreationRules: {
      ...resolveCharacterCreationPatch(undefined, getStandardStartingWealthRules(rulesetId)),
      abilityGeneration: DEFAULT_ABILITY_GENERATION_RULES,
      armorClass: defaultCampaignMechanicsPatch().armorClass,
    },
    spellcastingProgression: resolveIndexedCampaignSpellcastingProgressionConfig(
      rulesetId,
      undefined,
    ),
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'new_pc' },
    ...overrides,
  }
}
