import type { FormItem } from '@rpg/ui/form'

import {
  MONSTER_TURN_LIMIT_LABEL,
  MONSTER_TURN_LIMIT_OPTION_LABEL,
} from '../list/monster-action-list-labels'

export function monsterActionTurnLimitField(boundName = 'onceUntilNextTurn'): FormItem {
  return {
    type: 'boolean',
    name: boundName,
    label: MONSTER_TURN_LIMIT_LABEL,
    omitImplicitDefault: true,
    shouldUnregister: false,
    optionalDisclosure: {
      intent: 'add',
      actionSubject: 'turn limit',
      addLabel: 'Add turn limit',
      labeled: true,
      removeLabel: 'Remove turn limit',
      openParticipation: 'copyOnly',
      absentValue: undefined,
      expandWhenPopulated: true,
      summary: {
        dependsOn: [],
        resolve: (_values, state) => (state.open ? MONSTER_TURN_LIMIT_OPTION_LABEL : undefined),
      },
    },
  }
}
