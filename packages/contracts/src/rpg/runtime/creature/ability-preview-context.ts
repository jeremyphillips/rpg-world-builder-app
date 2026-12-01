/** Closed context-adapter input for ability-preview score and bonus reads. */
export type AbilityPreviewContextAdapter =
  | { kind: 'challenge-rating' }
  | {
      kind: 'direct'
      abilityScoresPath: string
      proficiencyBonusPath: string
      read?: never
    }
