import type { FieldChoiceRecommendation } from '../recommendations/choice-recommendation.types'
import type { FieldDynamicChoiceRecommendation } from '../recommendations/field-dynamic-choice-recommendation.types'
import type { FieldDynamicRecommendation } from './field-dynamic.types'
import type { FieldLayoutRecommendation } from '../../components/field/anatomy/field-recommendation.types'

/** Static inline or grouped recommendation band (non-choice projection). */
type FieldLayoutRecommendationStatic = {
  recommendation: FieldLayoutRecommendation
  recommendationResolve?: never
  choiceRecommendation?: never
  choiceRecommendationResolve?: never
}

type FieldLayoutRecommendationDynamic = {
  recommendation?: never
  recommendationResolve: FieldDynamicRecommendation
  choiceRecommendation?: never
  choiceRecommendationResolve?: never
}

type FieldChoiceRecommendationStatic = {
  recommendation?: never
  recommendationResolve?: never
  choiceRecommendation: FieldChoiceRecommendation
  choiceRecommendationResolve?: never
}

type FieldChoiceRecommendationDynamic = {
  recommendation?: never
  recommendationResolve?: never
  choiceRecommendation?: never
  choiceRecommendationResolve: FieldDynamicChoiceRecommendation
}

type FieldRecommendationAbsent = {
  recommendation?: undefined
  recommendationResolve?: never
  choiceRecommendation?: never
  choiceRecommendationResolve?: never
}

/**
 * One recommendation input per choice field — static layout, dynamic layout, choice
 * payload, dynamic choice, or absent. Never combine static with dynamic or choice with layout markup.
 */
export type ChoiceFieldRecommendationConfig =
  | FieldLayoutRecommendationStatic
  | FieldLayoutRecommendationDynamic
  | FieldChoiceRecommendationStatic
  | FieldChoiceRecommendationDynamic
  | FieldRecommendationAbsent

export type {
  FieldChoiceRecommendation,
  FieldRecommendationSource,
} from '../recommendations/choice-recommendation.types'
