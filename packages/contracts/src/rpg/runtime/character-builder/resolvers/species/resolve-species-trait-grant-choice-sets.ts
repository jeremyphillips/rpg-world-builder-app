import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { resolveChoiceSetsFromActiveCohort } from '../grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'

/** Builds species trait and selected-heritage grant ChoiceSets at level 1. */
export function resolveSpeciesTraitGrantChoiceSets(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): ChoiceSet[] {
  const speciesId = draft.species.speciesId
  if (!speciesId) return []

  const species = catalogIndex.species.get(speciesId)
  if (!species) return []

  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    buildContext: context,
  })

  const speciesOccurrences = cohort.filter((occurrence) => {
    const kind = occurrence.sources[0]?.kind
    return kind === 'speciesTrait' || kind === 'heritageOption'
  })

  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined

  return resolveChoiceSetsFromActiveCohort(speciesOccurrences, catalogIndex, {
    draft,
    characterClass,
    buildContext: context,
  })
}
