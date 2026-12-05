import type { SpellcastingProfileIndex } from '../../../content/lib/ability-reference'
import type { Ability } from '../../../vocab/ability'

/** Builds a minimal spellcasting profile index without monster section fixtures. */
export function testSpellcastingProfileIndex(
  entryId: string,
  ability: Ability,
): SpellcastingProfileIndex {
  return new Map([
    [
      entryId,
      {
        id: entryId,
        section: 'actions',
        ability,
        name: 'Spellcasting',
      },
    ],
  ]) as SpellcastingProfileIndex
}
