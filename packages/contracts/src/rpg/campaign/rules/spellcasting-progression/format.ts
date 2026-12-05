import { formatOrdinal } from '../../../primitives/prose'

/** Game-facing spell slot level label (1 → 1st, 2 → 2nd, …). */
export function formatSpellSlotLevelLabel(slotLevel: number): string {
  if (slotLevel <= 0) return '—'
  return formatOrdinal(slotLevel)
}
