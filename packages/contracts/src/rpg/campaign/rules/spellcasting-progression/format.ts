import { formatSpellLevel } from '../../../content/spell/levels'

/** Game-facing spell slot level label (1 → 1st, 2 → 2nd, …). */
export function formatSpellSlotLevelLabel(slotLevel: number): string {
  if (slotLevel <= 0) return '—'
  return formatSpellLevel(slotLevel)
}
