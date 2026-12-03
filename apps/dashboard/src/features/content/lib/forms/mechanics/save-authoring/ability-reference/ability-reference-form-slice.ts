import type { AbilityPreviewContextAdapter, SpellCastingSections } from '@rpg/contracts'

/** Form slice for ability-reference select options — host-neutral (not monster-specific). */
export type AbilityReferenceFormSlice = SpellCastingSections & {
  abilityScores?: Record<string, number | undefined>
  challengeRating?: string | number
}

export type AbilityReferencePreviewContext = AbilityPreviewContextAdapter
