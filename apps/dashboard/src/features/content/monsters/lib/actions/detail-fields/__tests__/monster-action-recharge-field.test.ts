import { isContainer } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { monsterActionRechargeField } from '../monster-action-recharge-field'
import { MONSTER_RECHARGE_SEED } from '../../recharge/monster-action-recharge'

describe('monsterActionRechargeField', () => {
  it('declares an included group with legend remove and inner control slot', () => {
    expect(monsterActionRechargeField('included', 'actions.0.limitedUse')).toMatchObject({
      kind: 'group',
      heading: {
        label: 'Recharges on',
        action: expect.anything(),
      },
      fields: [
        {
          kind: 'slot',
          composition: 'control',
          name: '_rechargeThreshold',
          boundNames: ['limitedUse'],
        },
      ],
    })
    expect(monsterActionRechargeField('included', 'actions.0.limitedUse')).not.toHaveProperty(
      'optionalDisclosure',
    )
  })

  it('declares an optional group with optionalDisclosure on limitedUse', () => {
    expect(monsterActionRechargeField('optional', 'actions.0.limitedUse')).toMatchObject({
      kind: 'group',
      name: 'limitedUse',
      heading: { labelVisibility: 'srOnly' },
      optionalDisclosure: {
        intent: 'add',
        actionSubject: 'recharge',
        seedWhen: expect.any(Function),
        expandWhenPopulated: true,
        shouldSeedWhen: expect.any(Function),
        watchPaths: ['limitedUse.minRoll'],
        clearPaths: ['limitedUse'],
      },
      fields: [
        {
          kind: 'slot',
          composition: 'control',
          name: '_rechargeThreshold',
          boundNames: ['limitedUse'],
        },
      ],
    })
    const optionalRecharge = monsterActionRechargeField('optional', 'actions.0.limitedUse')
    expect(isContainer(optionalRecharge) && optionalRecharge.kind === 'group').toBe(true)
    if (!isContainer(optionalRecharge) || optionalRecharge.kind !== 'group') return
    expect(optionalRecharge.optionalDisclosure?.seedWhen?.({})).toEqual(MONSTER_RECHARGE_SEED)
  })
})
