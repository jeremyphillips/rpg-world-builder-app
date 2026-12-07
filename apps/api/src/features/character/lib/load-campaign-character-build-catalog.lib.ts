import type {
  CharacterBuildCatalog,
  CharacterClass,
  ContentPlayActor,
  SystemRulesetId,
} from '@rpg/contracts'

import { resolveClassesListForCampaign } from '../../content/classes/derive-classes-catalog'
import { resolveSubclassClassListSlice } from '../../content/classes/resolve-subclass-class-list-slice'
import { getContentTypeConfig } from '../../content'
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
import { subclassContentConfig } from '../../content/subclasses/subclasses.config'
import { listRulesetLanguageOptions } from '../../ruleset'

type CampaignCatalogContentType =
  | 'species'
  | 'spells'
  | 'equipment'
  | 'skill-proficiencies'
  | 'organizations'
  | 'feats'

async function listFilteredCampaignContent<T extends { id: string; campaignAccess: unknown }>(
  campaignId: string,
  contentType: CampaignCatalogContentType,
  filter: CatalogListFilter,
): Promise<T[]> {
  const config = getContentTypeConfig(contentType)
  const items = (await resolveCatalogForCampaign(config, campaignId)) as T[]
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
      listFilteredCampaignContent(campaignId, 'species', filter),
      loadCampaignClasses(campaignId, filter),
      listFilteredCampaignContent(campaignId, 'spells', filter),
      listFilteredCampaignContent(campaignId, 'equipment', filter),
      listFilteredCampaignContent(campaignId, 'skill-proficiencies', filter),
      listFilteredCampaignContent(campaignId, 'organizations', filter),
      listFilteredCampaignContent(campaignId, 'feats', filter),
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
