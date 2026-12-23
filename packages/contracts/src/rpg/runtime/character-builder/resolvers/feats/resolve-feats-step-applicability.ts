import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../../context'
import { isCharacterBuildCatalogIndexed } from '../../resolution/resolve-character-build'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { resolveAvailableChoices } from '../registry/resolve-choices'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'
import { getChoiceSetStepId } from '../../steps'

function hasConfiguredExclusiveBranch(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): boolean {
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })

  return cohort.some((occurrence) => {
    if (occurrence.grant.kind !== 'exclusiveGrantChoice') return false
    const configuration = draft.featConfigurations?.[occurrence.key]
    return configuration?.kind === 'exclusiveBranch'
  })
}

/**
 * Whether the Feats wizard step should appear for the current draft.
 * Reads the same grant resolution inputs as choice content without calling
 * `resolveEffectiveBuilderSteps`.
 */
export function isFeatsBuilderStepApplicable(
  context: CharacterBuildContext,
  draft: CharacterBuilderDraft,
): boolean {
  if (!isCharacterBuildCatalogIndexed(context.catalog)) {
    return true
  }

  if (hasConfiguredExclusiveBranch(draft, context)) {
    return true
  }

  const choiceSets = resolveAvailableChoices(draft, context)
  return choiceSets.some((choiceSet) => getChoiceSetStepId(choiceSet) === 'feats')
}
