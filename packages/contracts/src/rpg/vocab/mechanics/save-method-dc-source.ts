import { keysFromEntries } from '../enum-schema'
import type { GameTermEntry } from '../types'

// ---------------------------------------------------------------------------
// Save method DC source — literals match saveMethodDcSourceSchema kinds.
// ---------------------------------------------------------------------------

export const SAVE_METHOD_DC_SOURCE_KIND_ENTRIES = {
  fixed: {
    label: 'Fixed',
    description: 'A specific save DC value authored on the effect.',
  },
  ability: {
    label: 'Ability-based',
    description: 'Uses an ability modifier, optionally with proficiency.',
  },
  spellcasting: {
    label: 'Spellcasting',
    description: 'Save DC derived from a spellcasting ability or shared entry.',
  },
  caster: {
    label: 'Caster',
    description: "Uses the caster's spell save DC.",
  },
} as const satisfies Record<string, GameTermEntry>

export type SaveMethodDcSourceKind = keyof typeof SAVE_METHOD_DC_SOURCE_KIND_ENTRIES

export const SAVE_METHOD_DC_SOURCE_KIND_IDS = keysFromEntries(SAVE_METHOD_DC_SOURCE_KIND_ENTRIES)

export function getSaveMethodDcSourceKindLabel(kind: SaveMethodDcSourceKind): string {
  return SAVE_METHOD_DC_SOURCE_KIND_ENTRIES[kind].label
}
