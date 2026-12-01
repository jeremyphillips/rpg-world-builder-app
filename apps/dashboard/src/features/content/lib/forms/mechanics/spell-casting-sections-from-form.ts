import { mergeLegendaryActionsBlock, type SpellCastingSections } from '@rpg/contracts'

import type { MonsterFormValues } from '../../../monsters/lib/monster-form-values'

export function spellCastingSectionsFromFormValues(
  values: Pick<MonsterFormValues, 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'>,
): SpellCastingSections {
  const block = values.legendaryActions
  return {
    actions: values.actions,
    bonusActions: values.bonusActions,
    reactions: values.reactions,
    ...(block ? { legendaryActions: mergeLegendaryActionsBlock(block, block.actions ?? []) } : {}),
  }
}
