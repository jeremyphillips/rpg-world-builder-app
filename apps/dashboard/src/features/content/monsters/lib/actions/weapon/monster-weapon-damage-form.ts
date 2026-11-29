import { splitSignedRollFlat } from '@rpg/contracts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Contract `flat` becomes the operator and amount the roll control edits. */
export function mapWeaponActionDamageToForm<T>(action: T): T {
  if (!isRecord(action) || action.kind !== 'weapon' || !isRecord(action.damage)) return action
  const damage = action.damage
  if (typeof damage.flat !== 'number') return action
  if (damage.flatOperator !== undefined || damage.flatAmount !== undefined) return action
  const split = splitSignedRollFlat(damage.flat)
  const { flat: _flat, ...rest } = damage
  return { ...action, damage: { ...rest, ...split } }
}
