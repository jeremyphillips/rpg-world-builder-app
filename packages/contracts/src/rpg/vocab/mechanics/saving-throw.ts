import { keysFromEntries } from '../enum-schema'
import type { GameTermEntry, VocabularyTerm } from '../types'

// ---------------------------------------------------------------------------
// Saving Throw — d20 defense against spells, traps, and similar effects.
// ---------------------------------------------------------------------------

export const SAVING_THROW_TERM = {
  label: 'Saving Throw',
  description:
    'A d20 roll, usually adding an ability modifier and proficiency when applicable, to resist an effect.',
  sentence: {
    singular: 'saving throw',
    plural: 'saving throws',
  },
} as const satisfies VocabularyTerm

/** Short table/sheet label — not a compact abbreviation like HP or XP. */
export const SAVING_THROW_SHORT_LABEL = 'Save'

/** Section heading for multiple saves on a stat block or sheet. */
export function getSavingThrowsSectionLabel(): string {
  return `${SAVING_THROW_TERM.label}s`
}

// ---------------------------------------------------------------------------
// Prose saving-throw DC source — literals match savingThrowDcSourceSchema.
// ---------------------------------------------------------------------------

export const SAVING_THROW_DC_SOURCE_KIND_ENTRIES = {
  fixed: {
    label: 'Fixed',
    description: 'A specific save DC value authored on the effect.',
  },
  spellcasting: {
    label: 'Spellcasting',
    description: 'Save DC derived from a spellcasting ability or shared entry.',
  },
} as const satisfies Record<string, GameTermEntry>

export type SavingThrowDcSourceKind = keyof typeof SAVING_THROW_DC_SOURCE_KIND_ENTRIES

export const SAVING_THROW_DC_SOURCE_KIND_IDS = keysFromEntries(SAVING_THROW_DC_SOURCE_KIND_ENTRIES)

export function getSavingThrowDcSourceKindLabel(kind: SavingThrowDcSourceKind): string {
  return SAVING_THROW_DC_SOURCE_KIND_ENTRIES[kind].label
}
