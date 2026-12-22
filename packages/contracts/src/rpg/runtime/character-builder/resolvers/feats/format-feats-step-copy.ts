import { getFeatCategoryLabel } from '../../../../vocab/feat'
import type { FeatChoiceGrant } from '../../../../content/lib/grants'

export function formatFeatsStepGroupHeading(category: FeatChoiceGrant['category']): string {
  return getFeatCategoryLabel(category)
}

export function formatFeatsStepAggregateLabel(selected: number, total: number): string {
  return `${selected} / ${total} chosen`
}

export function formatChooseOriginFeatInFeatsMessage(): string {
  return 'Choose an Origin feat in Feats'
}

export function formatChooseFightingStyleFeatInFeatsMessage(): string {
  return 'Choose a Fighting Style feat in Feats'
}
