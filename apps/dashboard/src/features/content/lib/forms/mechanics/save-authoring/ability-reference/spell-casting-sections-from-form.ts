import {
  mergeLegendaryActionsBlock,
  type MonsterLegendaryActionsBlockDraft,
  type SpellCastingSections,
} from '@rpg/contracts'

import type { AbilityReferenceFormSlice } from './ability-reference-form-slice'

export function spellCastingSectionsFromFormValues(
  values: Pick<
    AbilityReferenceFormSlice,
    'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
  >,
): SpellCastingSections {
  const block = values.legendaryActions
  return {
    actions: values.actions,
    bonusActions: values.bonusActions,
    reactions: values.reactions,
    ...(block
      ? {
          legendaryActions: mergeLegendaryActionsBlock(
            block,
            (block.actions ?? []) as MonsterLegendaryActionsBlockDraft['actions'],
          ) as SpellCastingSections['legendaryActions'],
        }
      : {}),
  }
}
