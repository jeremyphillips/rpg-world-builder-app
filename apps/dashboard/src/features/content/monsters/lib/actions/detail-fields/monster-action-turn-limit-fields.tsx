import type { FormItem } from '@rpg/ui/form'
import { createElement } from 'react'

import { MonsterActionTurnLimitControlSlot } from '../../../components/form/actions/shared/turn-limit.control.slot'
import {
  MONSTER_TURN_LIMIT_LABEL,
  MONSTER_TURN_LIMIT_OPTION_LABEL,
} from '../list/monster-action-list-labels'

export function monsterActionTurnLimitField(boundName = 'onceUntilNextTurn'): FormItem {
  return {
    kind: 'slot',
    composition: 'control',
    name: '_turnLimit',
    boundNames: [boundName],
    heading: {
      label: MONSTER_TURN_LIMIT_LABEL,
      hint: { text: MONSTER_TURN_LIMIT_OPTION_LABEL, position: 'below-label' },
    },
    render: ({ namePrefix }) =>
      createElement(MonsterActionTurnLimitControlSlot, { namePrefix, boundName }),
  }
}
