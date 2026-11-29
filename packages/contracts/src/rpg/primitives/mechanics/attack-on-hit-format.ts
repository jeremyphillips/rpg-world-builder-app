import { formatWeaponDamage } from '../../content/equipment/weapon-variant'
import { getTermSentenceForm } from '../../vocab/types'
import { CONDITION_TERM, getEffectConditionLabel } from '../../vocab/effect-condition'
import { getDamageTypeLabel } from '../../vocab/damage/vocabulary'
import type { OrderedEffect } from './ordered-effect'

/** Compact property-card segment for one resolved on-hit row. */
export function formatAttackOnHitEffectCompactSegment(effect: OrderedEffect): string {
  switch (effect.kind) {
    case 'damage': {
      const roll = formatWeaponDamage(effect.roll)
      return `${roll} (${getDamageTypeLabel(effect.damageType)})`
    }
    case 'condition':
      return getEffectConditionLabel(effect.conditionId)
    case 'note':
      return effect.description
    default: {
      const _exhaustive: never = effect
      return _exhaustive
    }
  }
}

/** Equipment effects summary line for one resolved on-hit row. */
export function formatAttackOnHitEffectSummarySegment(effect: OrderedEffect): string {
  if (effect.kind === 'condition') {
    const label = getEffectConditionLabel(effect.conditionId)
    return `${label} ${getTermSentenceForm(CONDITION_TERM, 1)}`
  }
  return formatAttackOnHitEffectCompactSegment(effect)
}
