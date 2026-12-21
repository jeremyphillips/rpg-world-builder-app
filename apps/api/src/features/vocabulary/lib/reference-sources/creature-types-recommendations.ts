import { loadSeedVocabularyOptionSet } from '@rpg/catalog/vocabulary'
import {
  CREATURE_TYPE_SET_ID,
  type ContentUsageBlocker,
  type MonsterRecommendationsPatch,
  type VocabularyOptionSetPatch,
  USAGE_BLOCKER_SOURCE_KEYS,
} from '@rpg/contracts'

import { loadPatchDocument, requireCampaignRuleset } from '../patch-document'
import { resolveVocabularySet } from '../resolve-vocabulary'
import { indexRecordsByVocabId } from './index-by-vocab-id'
import type { VocabularyUsageResolverContext } from '../vocabulary-usage-context'

type CreatureTypeRecommendationReferrer = {
  id: string
  label: string
  status: 'active' | 'disabled'
  monsterRecommendations?: MonsterRecommendationsPatch
}

function loadResolvedCreatureTypeReferrers(
  options: ReturnType<typeof resolveVocabularySet>,
): CreatureTypeRecommendationReferrer[] {
  return options.map((option) => ({
    id: option.id,
    label: option.label,
    status: option.status,
    monsterRecommendations: option.monsterRecommendations,
  }))
}

async function loadResolvedCreatureTypes(
  campaignId: string,
): Promise<CreatureTypeRecommendationReferrer[]> {
  const { rulesetId } = await requireCampaignRuleset(campaignId)
  const seed = loadSeedVocabularyOptionSet(rulesetId, CREATURE_TYPE_SET_ID)
  const patchDoc = await loadPatchDocument(campaignId, rulesetId)
  const vocabulary = (patchDoc?.vocabulary ?? []) as VocabularyOptionSetPatch[]
  const setPatch = vocabulary.find((entry) => entry.setId === CREATURE_TYPE_SET_ID)
  return loadResolvedCreatureTypeReferrers(resolveVocabularySet(seed, setPatch))
}

function toGameTermUsageBlocker(record: CreatureTypeRecommendationReferrer): ContentUsageBlocker {
  return {
    kind: 'game-term',
    sourceKey: USAGE_BLOCKER_SOURCE_KEYS.unknown,
    setId: CREATURE_TYPE_SET_ID,
    id: record.id,
    label: record.label,
  }
}

function extractSizeIds(record: CreatureTypeRecommendationReferrer): readonly string[] {
  return record.monsterRecommendations?.sizeIds ?? []
}

function extractSenseIds(record: CreatureTypeRecommendationReferrer): readonly string[] {
  return record.monsterRecommendations?.senseIds ?? []
}

/** Indexes creature-type size recommendations for size vocabulary usage. */
export async function indexCreatureTypeSizeRecommendationBlockersBySizeId(
  ctx: VocabularyUsageResolverContext,
): Promise<Map<string, ContentUsageBlocker[]>> {
  const records = await loadResolvedCreatureTypes(ctx.campaignId)
  return indexRecordsByVocabId(records, extractSizeIds, toGameTermUsageBlocker)
}

/** Indexes creature-type sense recommendations for sense vocabulary usage. */
export async function indexCreatureTypeSenseRecommendationBlockersBySenseId(
  ctx: VocabularyUsageResolverContext,
): Promise<Map<string, ContentUsageBlocker[]>> {
  const records = await loadResolvedCreatureTypes(ctx.campaignId)
  return indexRecordsByVocabId(records, extractSenseIds, toGameTermUsageBlocker)
}
