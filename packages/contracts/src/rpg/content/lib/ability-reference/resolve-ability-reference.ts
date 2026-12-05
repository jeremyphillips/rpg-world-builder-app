import type { Ability } from '../../../vocab/ability'
import type { ResolvedSpellCastingSource } from '../../monster/spellcasting/spell-casting-source'
import type { AbilityReference } from './ability-reference-schema'

export type SpellcastingProfileIndex = ReadonlyMap<string, ResolvedSpellCastingSource>

/** Resolves an ability reference to a governing ability using the spellcasting profile index. */
export function resolveAbilityReference(
  reference: AbilityReference,
  index: SpellcastingProfileIndex,
): Ability | undefined {
  if (reference.kind === 'ability') return reference.ability
  return index.get(reference.entryId)?.ability
}
