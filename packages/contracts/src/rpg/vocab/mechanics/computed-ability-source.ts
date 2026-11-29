import { keysFromEntries } from '../enum-schema'
import type { GameTermEntry } from '../types'

// ---------------------------------------------------------------------------
// Computed DC / bonus source — literals match monsterAbilitySourceSchema kinds.
// ---------------------------------------------------------------------------

export const COMPUTED_ABILITY_SOURCE_KIND_ENTRIES = {
  ability: {
    label: 'Ability-based',
    description: 'Uses an ability modifier, optionally with proficiency.',
  },
  spellcasting: {
    label: 'Spellcasting-based',
    description: 'Uses a spellcasting ability or shared spellcasting entry.',
  },
} as const satisfies Record<string, GameTermEntry>

export type ComputedAbilitySourceKind = keyof typeof COMPUTED_ABILITY_SOURCE_KIND_ENTRIES

export const COMPUTED_ABILITY_SOURCE_KIND_IDS = keysFromEntries(
  COMPUTED_ABILITY_SOURCE_KIND_ENTRIES,
)

export function getComputedAbilitySourceKindLabel(kind: ComputedAbilitySourceKind): string {
  return COMPUTED_ABILITY_SOURCE_KIND_ENTRIES[kind].label
}
