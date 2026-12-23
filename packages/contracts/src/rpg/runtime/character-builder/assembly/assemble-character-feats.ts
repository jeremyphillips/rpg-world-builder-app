import type { CharacterFeatEntry } from '../../character/sheet/equipment-inventory'
import type { FeatPickConfiguration } from '../draft/feat-pick-configuration'
import { featPickConfigurationSchema } from '../draft/feat-pick-configuration'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import { resolveOrderedFeatPicks } from '../resolvers/feats/resolve-ordered-feat-picks'

function selectionSourcesWithGrantRow(
  sources: CharacterSelectionSource[],
  grantRowId: string,
): CharacterSelectionSource[] {
  return sources.map((source) => ({ ...source, grantRowId }))
}

function parseFeatConfiguration(
  configuration: FeatPickConfiguration | undefined,
): FeatPickConfiguration | undefined {
  if (!configuration) return undefined
  const parsed = featPickConfigurationSchema.safeParse(configuration)
  return parsed.success ? parsed.data : undefined
}

function featEntrySources(
  occurrenceSources: CharacterFeatEntry['sources'],
  grantRowId: string,
): CharacterFeatEntry['sources'] {
  if (!occurrenceSources?.length) return occurrenceSources
  return selectionSourcesWithGrantRow(
    occurrenceSources,
    grantRowId,
  ) as CharacterFeatEntry['sources']
}

/** Assembles persisted feat rows with occurrence provenance and typed configuration. */
export function assembleCharacterFeats(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): CharacterFeatEntry[] {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  const featOccurrences = cohort.filter(
    (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
  )
  const orderedPicks = resolveOrderedFeatPicks(draft, catalogIndex, featOccurrences)

  return orderedPicks.map((pick) => {
    const storedConfiguration = parseFeatConfiguration(
      draft.featConfigurations?.[pick.occurrenceKey],
    )
    const choices = storedConfiguration ?? ({ kind: 'simple' } satisfies FeatPickConfiguration)

    return {
      featId: pick.featId,
      occurrenceKey: pick.occurrenceKey,
      sources: featEntrySources(pick.occurrence.sources, pick.occurrence.grant.id),
      choices,
    }
  })
}
