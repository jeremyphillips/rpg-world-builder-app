import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { resolveChoiceSetsFromActiveCohort } from '../grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'

/** Builds class feature grant ChoiceSets unlocked at the draft class level. */
export function resolveClassFeatureGrantChoiceSets(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  buildContext?: CharacterBuildContext,
): ChoiceSet[] {
  const classId = draft.class.classId
  if (!classId) return []

  const characterClass = catalogIndex.classes.get(classId)
  if (!characterClass) return []

  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext,
  })
  const classOccurrences = cohort.filter((occurrence) => {
    const kind = occurrence.sources[0]?.kind
    return kind === 'classFeature' || kind === 'subclassFeature'
  })

  return resolveChoiceSetsFromActiveCohort(classOccurrences, catalogIndex, {
    draft,
    characterClass,
    buildContext,
  })
}
