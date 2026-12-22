import type {
  CharacterBuildCatalog,
  CharacterClass,
  ContentPlayActor,
  Equipment,
  Feat,
  Organization,
  ResolvedSubclass,
  SkillProficiency,
  Species,
  Spell,
  SystemRulesetId,
} from '@rpg/contracts'
import type { ContentTypeConfig } from '../../content'
import {
  applyCatalogListFilter,
  attachCampaignAccessForTargetType,
  equipmentContentConfig,
  featContentConfig,
  organizationContentConfig,
  projectContentReadModel,
  resolveCatalogForCampaign,
  resolveClassesListForCampaign,
  resolveContentListForCampaign,
  resolveSubclassClassListSlice,
  skillProficiencyContentConfig,
  speciesContentConfig,
  spellContentConfig,
  subclassContentConfig,
  type CatalogListFilter,
  type CatalogMembershipFilterInput,
} from '../../content'
import { listRulesetLanguageOptions } from '../../ruleset'

type CampaignCatalogContentType =
  | 'species'
  | 'spells'
  | 'equipment'
  | 'skill-proficiencies'
  | 'organizations'
  | 'feats'

const recordsOnlyViewer = { viewerIsManager: false } as const

function stripRecordsOnlyProjection<T extends Record<string, unknown>>(row: T): T {
  return projectContentReadModel(row, { viewer: recordsOnlyViewer })
}

async function listFilteredCampaignCatalogItems<T extends { id: string }>(
  campaignId: string,
  contentType: CampaignCatalogContentType,
  config: ContentTypeConfig<T>,
  filter: CatalogListFilter,
): Promise<T[]> {
  const items = await resolveCatalogForCampaign(config, campaignId)
  const withCampaignAccess = await attachCampaignAccessForTargetType(campaignId, contentType, items)
  const visible = applyCatalogListFilter(withCampaignAccess, filter) as T[]
  return visible.map((row) => stripRecordsOnlyProjection(row as Record<string, unknown>)) as T[]
}

async function loadCampaignClasses(
  campaignId: string,
  filter: CatalogListFilter,
): Promise<{ classes: CharacterClass[]; subclasses: ResolvedSubclass[] }> {
  const { items } = await resolveClassesListForCampaign(campaignId)
  const withCampaignAccess = await attachCampaignAccessForTargetType(campaignId, 'classes', items)
  const visibleClasses = applyCatalogListFilter(withCampaignAccess, filter)
  const subclassCatalog = await resolveContentListForCampaign(subclassContentConfig, campaignId)
  const { summariesByClassId, builderSubclasses } = await resolveSubclassClassListSlice(
    campaignId,
    filter,
    subclassCatalog,
  )

  return {
    classes: (visibleClasses as CharacterClass[]).map((characterClass) =>
      stripRecordsOnlyProjection({
        ...characterClass,
        subclasses: summariesByClassId.get(characterClass.id) ?? [],
      } as Record<string, unknown>),
    ) as CharacterClass[],
    subclasses: builderSubclasses,
  }
}

/** Campaign-scoped playable catalog for server PC finalization during onboarding. */
export async function loadCampaignCharacterBuildCatalog({
  campaignId,
  rulesetId,
  membership,
  playActor,
}: {
  campaignId: string
  rulesetId: SystemRulesetId
  membership: CatalogMembershipFilterInput
  playActor: ContentPlayActor
}): Promise<CharacterBuildCatalog> {
  const filter: CatalogListFilter = {
    mode: 'play',
    membership,
    playActor,
  }

  const [species, classSlice, spells, equipment, skillProficiencies, organizations, feats] =
    await Promise.all([
      listFilteredCampaignCatalogItems<Species>(
        campaignId,
        'species',
        speciesContentConfig,
        filter,
      ),
      loadCampaignClasses(campaignId, filter),
      listFilteredCampaignCatalogItems<Spell>(campaignId, 'spells', spellContentConfig, filter),
      listFilteredCampaignCatalogItems<Equipment>(
        campaignId,
        'equipment',
        equipmentContentConfig,
        filter,
      ),
      listFilteredCampaignCatalogItems<SkillProficiency>(
        campaignId,
        'skill-proficiencies',
        skillProficiencyContentConfig,
        filter,
      ),
      listFilteredCampaignCatalogItems<Organization>(
        campaignId,
        'organizations',
        organizationContentConfig,
        filter,
      ),
      listFilteredCampaignCatalogItems<Feat>(campaignId, 'feats', featContentConfig, filter),
    ])

  return {
    species,
    classes: classSlice.classes,
    subclasses: classSlice.subclasses,
    spells,
    equipment,
    skillProficiencies,
    organizations,
    feats,
    languages: listRulesetLanguageOptions(rulesetId),
  }
}
