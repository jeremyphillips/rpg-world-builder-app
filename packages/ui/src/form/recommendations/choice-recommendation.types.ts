/** Shared source label for creature-type and catalog-driven suggestions. */
export type FieldRecommendationSourceFor = {
  kind: 'for'
  label: string
}

export type FieldRecommendationSource = FieldRecommendationSourceFor

/** Choice-tied recommendation input — option labels come from resolved options at projection time. */
export type FieldChoiceRecommendation = {
  kind: 'choice'
  source: FieldRecommendationSource
  values: readonly string[]
}
