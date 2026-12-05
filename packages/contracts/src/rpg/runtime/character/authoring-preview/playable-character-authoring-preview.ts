import type { Ability } from '../../../vocab/ability'
import type { SaveDcContext } from '../../creature/save-dc/resolve-save-dc'

/** Standard-array scores for species save-trait authoring previews (level 1). */
export const PLAYABLE_CHARACTER_AUTHORING_ABILITY_SCORES = {
  str: 15,
  dex: 14,
  con: 13,
  int: 12,
  wis: 10,
  cha: 8,
} as const satisfies Readonly<Partial<Record<Ability, number>>>

export const PLAYABLE_CHARACTER_AUTHORING_PROFICIENCY_BONUS = 2 as const

/** Save-DC context for species trait save authoring with `previewContext: { kind: 'character' }`. */
export function playableCharacterAuthoringSaveDcContext(): SaveDcContext {
  return {
    abilityScores: PLAYABLE_CHARACTER_AUTHORING_ABILITY_SCORES,
    proficiencyBonus: PLAYABLE_CHARACTER_AUTHORING_PROFICIENCY_BONUS,
  }
}
