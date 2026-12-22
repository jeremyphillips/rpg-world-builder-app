import type { Feat } from '../../../../content/feat'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import {
  featPickAbilityScoreImprovementConfigurationSchema,
  type FeatPickConfiguration,
} from '../../draft/feat-pick-configuration'
import type { ActiveGrantOccurrence } from '../grants/collect-active-character-grants'
import {
  activeGrantOccurrenceStoresFeatPick,
  resolveFeatSelectionChoiceSetId,
} from '../grants/feat-selection-choice-set-id'
import { resolveFeatContentId } from './feat-grant-eligibility'

function parseConfiguration(
  configuration: FeatPickConfiguration | undefined,
): FeatPickConfiguration | undefined {
  return configuration
}

function isFeatPickConfigurationComplete(
  _draft: CharacterBuilderDraft,
  _catalogIndex: CharacterBuildCatalogIndex,
  feat: Feat,
  configuration: FeatPickConfiguration | undefined,
): boolean {
  const creation = feat.creation?.kind

  if (creation === 'abilityScoreImprovement') {
    return featPickAbilityScoreImprovementConfigurationSchema.safeParse(configuration).success
  }

  if (creation === 'magicInitiate') {
    return configuration?.kind === 'magicInitiate'
  }

  if (creation === 'grappler') {
    return configuration?.kind === 'grappler'
  }

  if (creation === 'epicBoon') {
    return configuration?.kind === 'epicBoon'
  }

  if (creation === 'skilled') {
    return true
  }

  return true
}

export function isExclusiveBranchDecisionComplete(
  draft: CharacterBuilderDraft,
  occurrence: ActiveGrantOccurrence,
): boolean {
  if (occurrence.grant.kind !== 'exclusiveGrantChoice') return true
  const configuration = parseConfiguration(draft.featConfigurations?.[occurrence.key])
  return configuration?.kind === 'exclusiveBranch' && configuration.optionId.length > 0
}

/** Whether a feat grant occurrence has a stored pick and complete local configuration. */
export function isFeatGrantOccurrenceComplete(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  occurrence: ActiveGrantOccurrence,
): boolean {
  if (occurrence.grant.kind === 'exclusiveGrantChoice') {
    if (!isExclusiveBranchDecisionComplete(draft, occurrence)) return false
    if (!activeGrantOccurrenceStoresFeatPick(draft, occurrence)) {
      return true
    }
  }

  if (!activeGrantOccurrenceStoresFeatPick(draft, occurrence)) {
    return occurrence.grant.kind !== 'featChoice'
  }

  const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
  if (!choiceSetId) return false

  const selectedIds = draft.choiceSelections[choiceSetId] ?? []
  if (selectedIds.length === 0) return false

  const featId = resolveFeatContentId(selectedIds[0]!, catalogIndex)
  if (!featId) return false

  const feat = catalogIndex.featsById.get(featId)
  if (!feat) return false

  const configuration = parseConfiguration(draft.featConfigurations?.[occurrence.key])
  if (feat.creation) {
    return isFeatPickConfigurationComplete(draft, catalogIndex, feat, configuration)
  }

  return true
}
