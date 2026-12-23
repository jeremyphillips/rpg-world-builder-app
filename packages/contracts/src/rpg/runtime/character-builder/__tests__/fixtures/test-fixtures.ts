import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '../../../../content/lib/campaign-access'
import type { ClassStored, ResolvedSubclass } from '../../../../content/classes/class'
import type { SkillProficiency } from '../../../../content/skill-proficiency'
import type { Species } from '../../../../content/species'
import { resolveCharacterCreationPatch } from '../../../../campaign/patches/campaign-character-creation-patch'
import { defaultCampaignMechanicsPatch } from '../../../../campaign/patches/campaign-mechanics-patch'
import type { StartingWealthRules } from '../../../../campaign/rules/starting-wealth'
import { spellcastingProgressionTestConfig } from '../../../../campaign/rules/spellcasting-progression/fixtures'
import { DEFAULT_ABILITY_GENERATION_RULES } from '../../ability/ability-generation'
import type {
  CampaignNpcBuildContext,
  CampaignPcBuildContext,
  CharacterBuildCatalog,
  CharacterBuildContext,
  CharacterBuildLanguageOption,
  StandaloneBuildContext,
} from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { ChoiceSet } from '../../choice-set'
import { resolveChoiceSetStatuses } from '../../resolution/choice-set-status'
import type { CharacterBuildResolution } from '../../resolution/resolve-character-build'

export const builderTestLanguages = [
  {
    id: 'common',
    label: 'Common',
    description: 'Trade language.',
    category: 'standard',
  },
  {
    id: 'elvish',
    label: 'Elvish',
    description: 'Elven language.',
    category: 'standard',
  },
  {
    id: 'dwarvish',
    label: 'Dwarvish',
    description: 'Dwarven language.',
    category: 'standard',
  },
  {
    id: 'draconic',
    label: 'Draconic',
    description: 'Draconic language.',
    category: 'standard',
  },
  {
    id: 'abyssal',
    label: 'Abyssal',
    description: 'Infernal language.',
    category: 'rare',
  },
] as const satisfies readonly CharacterBuildLanguageOption[]

export const startingWealthSeed: StartingWealthRules = {
  name: 'Standard starting wealth',
  scope: { kind: 'standard' },
  tiers: [
    {
      id: 'tier-1',
      label: 'Levels 1–4',
      minLevel: 1,
      maxLevel: 20,
      includeNormalStartingEquipment: true,
      magicItemGrants: [],
    },
  ],
}

export const storedFighter: ClassStored = {
  id: 'srd-cc-5.2.1:fighter',
  slug: 'fighter',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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
        choices: [{ id: 'class-skills', choose: 2, from: ['athletics', 'acrobatics'] }],
      },
    },
  },
  features: [
    {
      id: 'fighter-subclass',
      kind: 'subclass-choice',
      level: 3,
      name: 'Subclass Choice',
    },
  ],
}

export const fighterClass = storedFighter

export const athleticsSkill = {
  id: 'srd-cc-5.2.1:athletics',
  slug: 'athletics',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Athletics',
  ability: 'str',
  examples: ['Jump farther than normal', 'Stay afloat in rough water', 'Break something'],
} as const satisfies SkillProficiency

export const acrobaticsSkill = {
  ...athleticsSkill,
  id: 'srd-cc-5.2.1:acrobatics',
  slug: 'acrobatics',
  name: 'Acrobatics',
  ability: 'dex',
} as const satisfies SkillProficiency

export const dwarfSpecies = {
  id: 'srd-cc-5.2.1:dwarf',
  slug: 'dwarf',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Dwarf',
  description: '<p>Stout and hardy folk.</p>',
  creatureType: 'humanoid',
  sizes: ['medium'],
  movement: { walk: 30 },
  languageAffinities: ['dwarvish'],
  traits: [],
} as const satisfies Species

export const defenseFightingStyleFeat = {
  id: 'srd-cc-5.2.1:defense',
  slug: 'defense',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Defense',
  category: 'fighting-style',
  repeatable: { allowed: false },
  description: 'Armor training.',
} as const

export const championSubclass = {
  id: 'srd-cc-5.2.1:champion',
  slug: 'champion',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  classId: 'srd-cc-5.2.1:fighter',
  name: 'Champion',
  tagline: 'Pursue Physical Excellence in Combat',
  description: '<p>Champion subclass.</p>',
  features: [
    {
      kind: 'custom' as const,
      id: 'additional-fighting-style',
      name: 'Additional Fighting Style',
      level: 7,
      grantGroups: [
        {
          grants: [
            {
              id: 'fighting-style-feat',
              kind: 'featChoice' as const,
              category: 'fighting-style' as const,
              choose: 1,
            },
          ],
        },
      ],
    },
  ],
  campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
} as const satisfies ResolvedSubclass

export const builderTestCatalog: CharacterBuildCatalog = {
  species: [dwarfSpecies],
  classes: [fighterClass],
  subclasses: [championSubclass],
  spells: [],
  equipment: [],
  skillProficiencies: [athleticsSkill, acrobaticsSkill],
  organizations: [],
  feats: [defenseFightingStyleFeat],
  languages: [...builderTestLanguages],
}

export const builderTestRules = {
  ...resolveCharacterCreationPatch(undefined, startingWealthSeed),
  abilityGeneration: DEFAULT_ABILITY_GENERATION_RULES,
  armorClass: defaultCampaignMechanicsPatch().armorClass,
}

export const BUILDER_TEST_CAMPAIGN_ID = 'camp_1'

export function createStandalonePcBuildContext(
  overrides: Partial<StandaloneBuildContext> = {},
): StandaloneBuildContext {
  const rulesetId = overrides.rulesetId ?? 'srd-cc-5.2.1'

  return {
    characterKind: 'pc',
    rulesScope: { type: 'ruleset', rulesetId },
    ownershipTarget: { type: 'user' },
    rulesetId,
    catalog: builderTestCatalog,
    characterCreationRules: builderTestRules,
    spellcastingProgression: spellcastingProgressionTestConfig,
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'new_pc' },
    ...overrides,
  }
}

export function createCampaignNpcBuildContext(
  overrides: Partial<CampaignNpcBuildContext> = {},
): CampaignNpcBuildContext {
  const rulesetId = overrides.rulesetId ?? 'srd-cc-5.2.1'
  const campaignId =
    overrides.rulesScope?.type === 'campaign'
      ? overrides.rulesScope.campaignId
      : BUILDER_TEST_CAMPAIGN_ID
  const rulesScope = overrides.rulesScope ?? { type: 'campaign', campaignId, rulesetId }

  return {
    characterKind: 'npc',
    rulesScope,
    ownershipTarget: overrides.ownershipTarget ?? {
      type: 'campaign',
      campaignId: rulesScope.campaignId,
    },
    acquisition: overrides.acquisition ?? {
      kind: 'campaign_npc',
      campaignId: rulesScope.campaignId,
    },
    rulesetId,
    catalog: builderTestCatalog,
    characterCreationRules: builderTestRules,
    spellcastingProgression: spellcastingProgressionTestConfig,
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'npc' },
    ...overrides,
  }
}

export function createCampaignPcBuildContext(
  overrides: Partial<CampaignPcBuildContext> = {},
): CampaignPcBuildContext {
  const rulesetId = overrides.rulesetId ?? 'srd-cc-5.2.1'
  const campaignId =
    overrides.rulesScope?.type === 'campaign'
      ? overrides.rulesScope.campaignId
      : BUILDER_TEST_CAMPAIGN_ID
  const rulesScope = overrides.rulesScope ?? { type: 'campaign', campaignId, rulesetId }

  return {
    characterKind: 'pc',
    rulesScope,
    ownershipTarget: overrides.ownershipTarget ?? { type: 'user', userId: 'user_1' },
    acquisition: overrides.acquisition ?? {
      kind: 'campaign_pc_onboarding',
      campaignId: rulesScope.campaignId,
    },
    rulesetId,
    catalog: builderTestCatalog,
    characterCreationRules: builderTestRules,
    spellcastingProgression: spellcastingProgressionTestConfig,
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'new_pc' },
    ...overrides,
  }
}

/** Builds a legal {@link CharacterBuildContext} union for tests (standalone PC by default). */
export function createCharacterBuildContext(
  overrides: Partial<CharacterBuildContext> = {},
): CharacterBuildContext {
  const characterKind = overrides.characterKind ?? 'pc'
  if (characterKind === 'npc') {
    return createCampaignNpcBuildContext(overrides as Partial<CampaignNpcBuildContext>)
  }

  const rulesScope = overrides.rulesScope ?? {
    type: 'ruleset',
    rulesetId: overrides.rulesetId ?? 'srd-cc-5.2.1',
  }

  if (rulesScope.type === 'campaign') {
    return createCampaignPcBuildContext(overrides as Partial<CampaignPcBuildContext>)
  }

  return createStandalonePcBuildContext(overrides as Partial<StandaloneBuildContext>)
}

export const builderTestContext: CharacterBuildContext = createCharacterBuildContext()

/** Lightweight ready resolution for step and validation unit tests. */
export function testCharacterBuildResolution(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
  context: CharacterBuildContext = builderTestContext,
): CharacterBuildResolution {
  return {
    draft,
    context,
    catalog: 'ready',
    choices: {
      status: 'ready',
      choiceSets,
      statuses: resolveChoiceSetStatuses(choiceSets, draft.choiceSelections),
    },
    loadout: { status: 'unavailable', reason: 'choices_unavailable' },
  }
}
