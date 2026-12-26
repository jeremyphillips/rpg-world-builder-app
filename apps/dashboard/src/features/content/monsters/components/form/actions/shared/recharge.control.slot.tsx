import { Field, NumberInput } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import { MONSTER_LIMIT_RECHARGES_ON_LABEL } from '../../../../lib/actions/detail-fields/monster-action-mechanic-labels'
import {
  completeRecharge,
  rechargeValueFromRaw,
} from '../../../../lib/actions/recharge/monster-action-recharge'
import { useMonsterActionLimitedUseRechargeWrite } from './monster-action-recharge-write.client'

export function MonsterActionRechargeControlSlot({ namePrefix }: { namePrefix?: string }) {
  const controlProps = useFieldControlProps()
  const name = namePrefix ? `${namePrefix}.limitedUse` : 'limitedUse'
  const write = useMonsterActionLimitedUseRechargeWrite(name)
  const current = useWatch({ name })
  const recharge = completeRecharge(current)

  return (
    <Field.Control>
      <NumberInput
        id={controlProps.id}
        stepperMin={2}
        stepperMax={6}
        hideSteppers
        disabled={controlProps.disabled}
        aria-label={MONSTER_LIMIT_RECHARGES_ON_LABEL}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        value={recharge?.minRoll ?? ''}
        onChange={(event) => write(rechargeValueFromRaw(event.target.value))}
      />
    </Field.Control>
  )
}
