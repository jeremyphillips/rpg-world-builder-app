import type { ControlSlotConfig, FormItem, GroupConfig } from '@rpg/ui/form'
import { createElement } from 'react'

import { MonsterActionRechargeControlSlot } from '../../../components/form/actions/shared/recharge.control.slot'
import { MonsterActionRechargeRemoveAction } from '../../../components/form/actions/shared/recharge-remove.action'
import { completeRecharge, MONSTER_RECHARGE_SEED } from '../recharge/monster-action-recharge'
import {
  MONSTER_LIMIT_RECHARGES_ON_LABEL,
  monsterLimitRechargesOnHint,
} from './monster-action-mechanic-labels'

function rechargeThresholdHint() {
  return {
    resolve: {
      dependsOn: ['limitedUse.minRoll'],
      hintWhen: (values: Record<string, unknown>) =>
        monsterLimitRechargesOnHint(values['limitedUse.minRoll']),
    },
  } as const
}

function rechargeThresholdControlSlot(): ControlSlotConfig {
  return {
    kind: 'slot',
    composition: 'control',
    name: '_rechargeThreshold',
    boundNames: ['limitedUse'],
    render: ({ namePrefix }) => createElement(MonsterActionRechargeControlSlot, { namePrefix }),
  }
}

export function monsterActionRechargeField(
  presentation: 'included' | 'optional',
  limitedUsePath: string,
): FormItem {
  if (presentation === 'included') {
    const includedGroup: GroupConfig = {
      kind: 'group',
      heading: {
        label: MONSTER_LIMIT_RECHARGES_ON_LABEL,
        hint: rechargeThresholdHint(),
        action: createElement(MonsterActionRechargeRemoveAction, { name: limitedUsePath }),
      },
      headingScale: 'field',
      fields: [rechargeThresholdControlSlot()],
    }
    return includedGroup
  }

  const optionalGroup: GroupConfig = {
    kind: 'group',
    name: 'limitedUse',
    heading: {
      label: MONSTER_LIMIT_RECHARGES_ON_LABEL,
      hint: rechargeThresholdHint(),
      labelVisibility: 'srOnly',
    },
    headingScale: 'field',
    optionalDisclosure: {
      intent: 'add',
      actionSubject: 'recharge',
      seedWhen: () => MONSTER_RECHARGE_SEED,
      shouldSeedWhen: (value) => completeRecharge(value) === undefined,
      expandWhenPopulated: true,
      watchPaths: ['limitedUse.minRoll'],
      clearPaths: ['limitedUse'],
    },
    fields: [rechargeThresholdControlSlot()],
  }
  return optionalGroup
}
