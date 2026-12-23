import { formatFieldMessage } from '../../../../validation/define-message'
import { getAbilityLabel } from '../../../vocab/ability'
import type { BuilderGraphChange } from './builder-graph-proposal.types'
import type { CharacterBuilderDraft } from './draft'
import type { FeatPickConfiguration } from './feat-pick-configuration'
import type { BuilderGraphChangeLossGroup } from './present-builder-graph-change-proposal'
import { characterBuilderGraphChangeMessages } from '../messages/character-builder-graph-change-messages'

function formatConfigurationLossLines(configuration: FeatPickConfiguration | undefined): string[] {
  if (!configuration) return []

  switch (configuration.kind) {
    case 'magicInitiate':
      return [
        `Spell list: ${configuration.list}`,
        `Casting ability: ${getAbilityLabel(configuration.castingAbility)}`,
      ]
    case 'abilityScoreImprovement': {
      const abilities = configuration.abilities
        .map((ability) => getAbilityLabel(ability))
        .join(', ')
      return [configuration.mode === 'plus2' ? `${abilities} +2` : `${abilities} +1 each`]
    }
    case 'grappler':
      return [`Ability increase: ${getAbilityLabel(configuration.ability)}`]
    case 'epicBoon':
      return [`Ability increase: ${getAbilityLabel(configuration.ability)}`]
    case 'exclusiveBranch':
      return [`Path: ${configuration.optionId}`]
    default:
      return []
  }
}

export function resolveFeatGraphConfigurationLossGroups(args: {
  baseDraft: CharacterBuilderDraft
  change: Extract<BuilderGraphChange, { type: 'setFeatSelection' | 'setFeatConfiguration' }>
}): BuilderGraphChangeLossGroup[] {
  const configuration = args.baseDraft.featConfigurations?.[args.change.occurrenceKey]
  const lines = formatConfigurationLossLines(configuration)
  if (lines.length === 0) return []

  return [
    {
      categoryLabel: formatFieldMessage(
        characterBuilderGraphChangeMessages.lossCategoryImprovements(),
      ),
      lines,
    },
  ]
}
