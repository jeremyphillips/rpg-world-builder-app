import type { Feat } from '../../../content/feat'
import { ABILITY_SCORE_MAX, ABILITY_IDS, type Ability } from '../../../vocab/ability'

type AbilityScores = Partial<Record<Ability, number>>
import type { FeatPickConfiguration } from '../draft/feat-pick-configuration'
import type { CharacterBuilderDraft } from '../draft/draft'

export type EffectiveAbilityScoreInput = {
  draft: CharacterBuilderDraft
  featConfigurations: Readonly<Record<string, FeatPickConfiguration>>
  orderedFeatIds: readonly { occurrenceKey: string; featId: string }[]
  featsById: ReadonlyMap<string, Feat>
}

function baseScores(draft: CharacterBuilderDraft): AbilityScores {
  const scores: AbilityScores = {}
  for (const ability of ABILITY_IDS) {
    const value = draft.abilities.scores?.[ability]
    if (value !== undefined) scores[ability] = value
  }
  return scores
}

function capForFeat(feat: Feat | undefined, defaultCap: number): number {
  const creation = feat?.creation
  if (creation?.kind === 'epicBoon') return creation.abilityScoreCap
  if (creation?.kind === 'abilityScoreImprovement') return creation.abilityScoreCap
  if (creation?.kind === 'grappler') return creation.abilityScoreCap
  return defaultCap
}

function applyIncrease(scores: AbilityScores, ability: Ability, amount: number, cap: number): void {
  const current = scores[ability] ?? 0
  scores[ability] = Math.min(current + amount, cap)
}

/** Derives effective ability scores from base assignment plus applied feat configurations. */
export function resolveEffectiveAbilityScores(input: EffectiveAbilityScoreInput): AbilityScores {
  const scores = baseScores(input.draft)

  for (const pick of input.orderedFeatIds) {
    const feat = input.featsById.get(pick.featId)
    const configuration = input.featConfigurations[pick.occurrenceKey]
    const cap = capForFeat(feat, ABILITY_SCORE_MAX)

    if (configuration?.kind === 'abilityScoreImprovement') {
      if (configuration.mode === 'plus2' && configuration.abilities[0]) {
        applyIncrease(scores, configuration.abilities[0], 2, cap)
      } else if (configuration.mode === 'split') {
        for (const ability of configuration.abilities) {
          applyIncrease(scores, ability, 1, cap)
        }
      }
      continue
    }

    if (configuration?.kind === 'grappler') {
      applyIncrease(scores, configuration.ability, 1, cap)
      continue
    }

    if (configuration?.kind === 'epicBoon') {
      applyIncrease(scores, configuration.ability, 1, capForFeat(feat, ABILITY_SCORE_MAX))
      continue
    }

    if (feat?.creation?.kind === 'grappler' && configuration?.kind === 'simple') {
      // Grappler requires explicit ability choice; skip until configured.
      continue
    }
  }

  return scores
}
