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
    actions: values.actions as SpellCastingSections['actions'],
    bonusActions: values.bonusActions as SpellCastingSections['bonusActions'],
    reactions: values.reactions as SpellCastingSections['reactions'],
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
