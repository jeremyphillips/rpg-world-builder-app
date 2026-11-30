/** Spell duration field kinds for spell authoring forms (instantaneous / timed / special). */
export const SPELL_DURATION_KINDS = ['instantaneous', 'timed', 'special'] as const

export const SPELL_DURATION_KIND_LABELS: Record<(typeof SPELL_DURATION_KINDS)[number], string> = {
  instantaneous: 'Instantaneous',
  timed: 'Timed',
  special: 'Special',
}
