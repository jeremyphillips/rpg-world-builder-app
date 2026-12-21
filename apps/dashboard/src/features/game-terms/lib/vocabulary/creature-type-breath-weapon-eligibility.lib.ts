import { getPresetFamily } from '@rpg/contracts'

/** Whether Breath Weapon can be offered as a creature-type recommendation for this product. */
export function isCreatureTypeBreathWeaponRecommendationEligible(): boolean {
  const registration = getPresetFamily('monster-action', 'save', 'breath-weapon')
  return Boolean(registration && registration.presets.length > 0)
}
