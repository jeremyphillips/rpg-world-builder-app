import type {
  CharacterBuildCatalog,
  CharacterClass,
  ContentPlayActor,
  Equipment,
  Feat,
  Organization,
  SkillProficiency,
  Species,
  Spell,
  SystemRulesetId,
} from '@rpg/contracts'
import { resolveClassesListForCampaign } from '../../content/classes/derive-classes-catalog'
import { resolveSubclassClassListSlice } from '../../content/classes/resolve-subclass-class-list-slice'
import { equipmentContentConfig } from '../../content/equipment/equipment.config'
import { featContentConfig } from '../../content/feats/feats.config'
import type { ContentTypeConfig } from '../../content/lib/content-type-config'
import { organizationContentConfig } from '../../content/organizations/organizations.config'
import {
  resolveCatalogForCampaign,
  resolveContentListForCampaign,
} from '../../content/content.service'
import { attachCampaignAccessForTargetType } from '../../content/lib/content-campaign-access.service'
import {
  applyCatalogListFilter,
  type CatalogListFilter,
} from '../../content/lib/apply-catalog-list-filter'
import type { CatalogMembershipFilterInput } from '../../content/lib/filter-catalog-for-viewer'
import { skillProficiencyContentConfig } from '../../content/skill-proficiencies/skill-proficiencies.config'
import { speciesContentConfig } from '../../content/species/species.config'
import { spellContentConfig } from '../../content/spells/spells.config'
import { subclassContentConfig } from '../../content/subclasses/subclasses.config'
import { listRulesetLanguageOptions } from '../../ruleset'

type CampaignCatalogContentType =
  | 'species'
  | 'spells'
  | 'equipment'
  | 'skill-proficiencies'
  | 'organizations'
  | 'feats'

async function listFilteredCampaignCatalogItems<T extends { id: string }>(
  campaignId: string,
  contentType: CampaignCatalogContentType,
  config: ContentTypeConfig<T>,
  filter: CatalogListFilter,
): Promise<T[]> {
  const items = await resolveCatalogForCampaign(config, campaignId)
  const withCampaignAccess = await attachCampaignAccessForTargetType(campaignId, contentType, items)
  return applyCatalogListFilter(withCampaignAccess, filter) as T[]
}

async function loadCampaignClasses(
  campaignId: string,
  filter: CatalogListFilter,
): Promise<CharacterClass[]> {
  const { items } = await resolveClassesListForCampaign(campaignId)
  const withCampaignAccess = await attachCampaignAccessForTargetType(campaignId, 'classes', items)
  const visibleClasses = applyCatalogListFilter(withCampaignAccess, filter)
  const subclassCatalog = await resolveContentListForCampaign(subclassContentConfig, campaignId)
  const { summariesByClassId } = await resolveSubclassClassListSlice(
    campaignId,
    filter,
    subclassCatalog,
  )

  return (visibleClasses as CharacterClass[]).map((characterClass) => ({
    ...characterClass,
    subclasses: summariesByClassId.get(characterClass.id) ?? [],
  }))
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

  const [species, classes, spells, equipment, skillProficiencies, organizations, feats] =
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
    classes,
    spells,
    equipment,
    skillProficiencies,
    organizations,
    feats,
    languages: listRulesetLanguageOptions(rulesetId),
  }
}
