import {
  DEFAULT_ABILITY_GENERATION_RULES,
  DEFAULT_SYSTEM_RULESET_ID,
  defaultCampaignMechanicsPatch,
  indexCharacterBuildCatalog,
  isCharacterBuildCatalogIndexed,
  resolveCharacterCreationPatch,
  type CampaignNpcBuildContext,
  type CampaignPcBuildContext,
  type CharacterBuildCatalog,
  type CharacterBuildCatalogIndex,
  type EquipmentCatalogScope,
  type CharacterBuildContext,
  type StandaloneBuildContext,
} from '@rpg/contracts'

import type { CharacterBuilderHostProps } from '@/features/character'
import { resolveIndexedCampaignSpellcastingProgressionConfig } from '@rpg/catalog/spellcasting-progressions'
import { getStandardStartingWealthRules } from '@rpg/catalog/starting-wealth'

import { STORY_CAMPAIGN_ID } from '@/test/fixtures/constants'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'
import { makeSpecies } from '@/test/fixtures/factories/species'

const emptyCatalog: StandaloneBuildContext['catalog'] = {
  species: [],
  classes: [],
  subclasses: [],
  spells: [],
  equipment: [],
  skillProficiencies: [],
  organizations: [],
  feats: [],
  languages: [],
}

/** Dwarf-shaped species without naming metadata — for unsupported-name-generation tests. */
export const unsupportedNamingDwarfSpecies = makeSpecies({
  id: 'srd-cc-5.2.1:dwarf-no-naming',
  slug: 'dwarf-no-naming',
  name: 'Dwarf (no naming)',
  catalogLayer: 'system',
  campaignId: null,
  culture: undefined,
})

/** Homebrew species for naming-policy inheritance tests. */
export const homebrewSpeciesFixture = makeSpecies({
  id: 'homebrew:river-folk',
  slug: 'river-folk',
  name: 'River Folk',
  catalogLayer: 'homebrew',
})

export { populatedBuilderCatalog }

export const standaloneEquipmentReferenceScope = {
  rulesetId: DEFAULT_SYSTEM_RULESET_ID,
  campaignId: '',
} satisfies EquipmentCatalogScope

function defaultSpellcastingProgression(rulesetId: StandaloneBuildContext['rulesetId']) {
  return resolveIndexedCampaignSpellcastingProgressionConfig(rulesetId, undefined)
}

export function createStandaloneBuilderContextFixture(
  overrides: Partial<StandaloneBuildContext> = {},
): StandaloneBuildContext {
  const rulesetId = overrides.rulesetId ?? DEFAULT_SYSTEM_RULESET_ID

  return {
    characterKind: 'pc',

    rulesScope: { type: 'ruleset', rulesetId },
    ownershipTarget: { type: 'user' },
    rulesetId,
    catalog: emptyCatalog,
    characterCreationRules: {
      ...resolveCharacterCreationPatch(undefined, getStandardStartingWealthRules(rulesetId)),
      abilityGeneration: DEFAULT_ABILITY_GENERATION_RULES,
      armorClass: defaultCampaignMechanicsPatch().armorClass,
    },
    spellcastingProgression: defaultSpellcastingProgression(rulesetId),
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'new_pc' },
    ...overrides,
  }
}

export function createPopulatedStandaloneBuilderContextFixture(
  overrides: Partial<StandaloneBuildContext> = {},
): StandaloneBuildContext {
  return createStandaloneBuilderContextFixture({
    catalog: populatedBuilderCatalog,
    ...overrides,
  })
}

export function createStandaloneBuilderCatalogIndexFixture(
  context: StandaloneBuildContext = createStandaloneBuilderContextFixture(),
): CharacterBuildCatalogIndex {
  return indexCharacterBuildCatalog(context.catalog)
}

export function createCharacterBuilderHostProps(
  context: CharacterBuildContext = createStandaloneBuilderContextFixture(),
  overrides: Partial<CharacterBuilderHostProps> = {},
): CharacterBuilderHostProps {
  return {
    context,
    catalog: 'ready',
    submit: async () => ({ id: 'test-character' }),
    onSubmitted: () => {},
    onExit: () => {},
    ...overrides,
  }
}

export function createCampaignNpcBuilderContextFixture(
  overrides: Partial<CampaignNpcBuildContext> = {},
): CampaignNpcBuildContext {
  const rulesetId = overrides.rulesetId ?? DEFAULT_SYSTEM_RULESET_ID
  const campaignId = overrides.rulesScope?.campaignId ?? STORY_CAMPAIGN_ID

  return {
    characterKind: 'npc',
    rulesScope: { type: 'campaign', campaignId, rulesetId },
    ownershipTarget: { type: 'campaign', campaignId },
    acquisition: { kind: 'campaign_npc', campaignId },
    playActor: { kind: 'npc' },
    rulesetId,
    catalog: emptyCatalog,
    characterCreationRules: {
      ...resolveCharacterCreationPatch(undefined, getStandardStartingWealthRules(rulesetId)),
      abilityGeneration: DEFAULT_ABILITY_GENERATION_RULES,
      armorClass: defaultCampaignMechanicsPatch().armorClass,
    },
    spellcastingProgression: defaultSpellcastingProgression(rulesetId),
    permissions: { canCreateCharacter: true },
    ...overrides,
  }
}

/**
 * Campaign PC context with a catalog that fails {@link isCharacterBuildCatalogIndexed}
 * (simulates partial hydration before every collection is an array).
 */
export function createCampaignPcBuilderContextWithUnindexedCatalogFixture(
  omitCollection: keyof CharacterBuildCatalog = 'classes',
): CampaignPcBuildContext {
  const base = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
  const { [omitCollection]: _omitted, ...catalogWithoutCollection } = base.catalog
  void _omitted
  const catalog = catalogWithoutCollection as CharacterBuildCatalog
  if (isCharacterBuildCatalogIndexed(catalog)) {
    throw new Error(`Expected unindexed catalog after omitting ${omitCollection}`)
  }
  return { ...base, catalog }
}

export function createCampaignPcBuilderContextFixture(
  overrides: Partial<CampaignPcBuildContext> = {},
): CampaignPcBuildContext {
  const rulesetId = overrides.rulesetId ?? DEFAULT_SYSTEM_RULESET_ID
  const campaignId =
    overrides.rulesScope?.type === 'campaign' ? overrides.rulesScope.campaignId : STORY_CAMPAIGN_ID

  return {
    characterKind: 'pc',
    rulesScope: { type: 'campaign', campaignId, rulesetId },
    ownershipTarget: { type: 'user', userId: 'user-test-1' },
    acquisition: {
      kind: 'campaign_pc_onboarding',
      campaignId,
    },
    playActor: { kind: 'new_pc' },
    rulesetId,
    catalog: emptyCatalog,
    characterCreationRules: {
      ...resolveCharacterCreationPatch(undefined, getStandardStartingWealthRules(rulesetId)),
      startingLevel: 3,
      abilityGeneration: DEFAULT_ABILITY_GENERATION_RULES,
      armorClass: defaultCampaignMechanicsPatch().armorClass,
    },
    spellcastingProgression: defaultSpellcastingProgression(rulesetId),
    permissions: { canCreateCharacter: true },
    ...overrides,
  }
}
