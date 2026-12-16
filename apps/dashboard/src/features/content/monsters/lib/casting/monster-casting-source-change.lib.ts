import type { Ability } from '@rpg/contracts'

import { formatCastingSourceChangeNotice } from './monster-casting-notices'
import { monsterCastingDependentLabels } from '../actions/spell/monster-action-casting-summary'
import type { MonsterFormValues } from '../form/monster-form-values'

/** Blocks leaving a direct casting ability while dependents still share this source action. */
export function createMonsterCastingSourceBeforeValueChange(
  getValues: () => MonsterFormValues,
  sourceActionId: string | undefined,
  onBlocked?: (message: string) => void,
): (next: string, current: unknown) => boolean {
  return (next, current) => {
    const ability = current as { kind?: string; ability?: Ability } | undefined
    const leavingDirect =
      ability?.kind === 'ability' &&
      typeof ability.ability === 'string' &&
      next !== '' &&
      !next.endsWith(ability.ability)
    if (leavingDirect && sourceActionId) {
      const dependents = monsterCastingDependentLabels(getValues(), sourceActionId)
      if (dependents.length > 0) {
        onBlocked?.(formatCastingSourceChangeNotice(dependents))
        return false
      }
    }
    return true
  }
}
