import type {
  MonsterRecommendationsPatch,
  VocabularyOption,
  VocabularyOptionSet,
  VocabularyOptionSetPatch,
  VocabularySystemEntryPatchEntry,
} from '@rpg/contracts'

const RECOMMENDATION_FIELDS = [
  'alignments',
  'sizeIds',
  'senseIds',
  'skillRefs',
  'actionFamilies',
] as const satisfies readonly (keyof MonsterRecommendationsPatch)[]

function resolveLanguageAffinities(
  seedAffinities: string[] | undefined,
  patch: Pick<VocabularySystemEntryPatchEntry, 'languageAffinities'> | undefined,
  campaignAffinities: string[] | undefined,
): string[] | undefined {
  if (campaignAffinities !== undefined) {
    return campaignAffinities
  }

  if (patch?.languageAffinities !== undefined) {
    return patch.languageAffinities
  }

  return seedAffinities
}

function assignMonsterRecommendationField<K extends (typeof RECOMMENDATION_FIELDS)[number]>(
  resolved: MonsterRecommendationsPatch,
  field: K,
  value: NonNullable<MonsterRecommendationsPatch[K]>,
): void {
  resolved[field] = value
}

function resolveMonsterRecommendations(
  seedRecommendations: MonsterRecommendationsPatch | undefined,
  patch: Pick<VocabularySystemEntryPatchEntry, 'monsterRecommendations'> | undefined,
  campaignRecommendations: MonsterRecommendationsPatch | undefined,
): MonsterRecommendationsPatch | undefined {
  if (campaignRecommendations !== undefined) {
    return campaignRecommendations
  }

  const resolved: MonsterRecommendationsPatch = {}

  for (const field of RECOMMENDATION_FIELDS) {
    const patchValue = patch?.monsterRecommendations?.[field]
    if (patchValue !== undefined) {
      assignMonsterRecommendationField(resolved, field, patchValue)
      continue
    }

    const seedValue = seedRecommendations?.[field]
    if (seedValue !== undefined) {
      assignMonsterRecommendationField(resolved, field, seedValue)
    }
  }

  return Object.keys(resolved).length > 0 ? resolved : undefined
}

/** Merge catalog seed with a campaign vocabulary patch into one resolved set. */
export function resolveVocabularySet(
  seed: VocabularyOptionSet,
  setPatch: VocabularyOptionSetPatch | undefined,
): VocabularyOption[] {
  const systemPatches = new Map(
    (setPatch?.systemEntryPatches ?? []).map((patch) => [patch.id, patch]),
  )
  const removedCampaignIds = new Set(setPatch?.removedCampaignEntryIds ?? [])
  const campaignEntries = (setPatch?.campaignEntries ?? []).filter(
    (entry) => !removedCampaignIds.has(entry.id),
  )
  const campaignById = new Map(campaignEntries.map((entry) => [entry.id, entry]))

  // fallow-ignore-next-line complexity — per-option patch merge keeps seed/patch precedence local
  const resolvedSystem = seed.options.map((seedOption) => {
    const patch = systemPatches.get(seedOption.id)
    const languageAffinities = resolveLanguageAffinities(
      seedOption.languageAffinities,
      patch,
      undefined,
    )
    const monsterRecommendations = resolveMonsterRecommendations(
      seedOption.monsterRecommendations,
      patch,
      undefined,
    )

    return {
      id: seedOption.id,
      label: patch?.label ?? seedOption.label,
      description: patch?.description ?? seedOption.description,
      source: 'system' as const,
      status: patch?.status ?? seedOption.status,
      ...(patch?.media !== undefined ? { media: patch.media } : {}),
      ...(languageAffinities !== undefined ? { languageAffinities } : {}),
      ...(monsterRecommendations !== undefined ? { monsterRecommendations } : {}),
      ...(seedOption.parentId !== undefined ? { parentId: seedOption.parentId } : {}),
      ...(seedOption.allowedCreatureTypes !== undefined
        ? { allowedCreatureTypes: seedOption.allowedCreatureTypes }
        : {}),
    }
  })

  const campaignOptions: VocabularyOption[] = []
  for (const entry of campaignById.values()) {
    if (resolvedSystem.some((option) => option.id === entry.id)) {
      continue
    }
    campaignOptions.push({
      id: entry.id,
      label: entry.label,
      description: entry.description,
      source: 'campaign',
      status: entry.status ?? 'active',
      media: entry.media,
      ...(entry.languageAffinities !== undefined
        ? { languageAffinities: entry.languageAffinities }
        : {}),
      ...(entry.monsterRecommendations !== undefined
        ? { monsterRecommendations: entry.monsterRecommendations }
        : {}),
    })
  }

  return [...resolvedSystem, ...campaignOptions]
}
