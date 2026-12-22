import type { FieldRecommendationResolveContext } from '../field-config/field-dynamic.types'
import type { FieldChoiceRecommendation } from './choice-recommendation.types'
import type { ChoiceRecommendationActionBuilder } from './project-choice-recommendation.lib'

/** Resolves a discriminated choice recommendation from watched form values. */
export interface FieldDynamicChoiceRecommendation {
  dependsOn: readonly string[]
  choiceRecommendationWhen: (
    values: Record<string, unknown>,
    ctx: FieldRecommendationResolveContext,
  ) => FieldChoiceRecommendation | null
  /** Required for add comboboxes — builds inline/group layout from projected eligible values. */
  choiceRecommendationActionBuilder?: ChoiceRecommendationActionBuilder
}

export type DynamicChoiceRecommendationResolveResult = {
  choice: FieldChoiceRecommendation | null
  actionBuilder?: ChoiceRecommendationActionBuilder
}

export function resolveDynamicChoiceRecommendation(
  config: FieldDynamicChoiceRecommendation | undefined,
  values: Record<string, unknown>,
  ctx: FieldRecommendationResolveContext,
): DynamicChoiceRecommendationResolveResult {
  if (!config) return { choice: null }
  const choice = config.choiceRecommendationWhen(values, ctx)
  return {
    choice,
    actionBuilder: config.choiceRecommendationActionBuilder,
  }
}
