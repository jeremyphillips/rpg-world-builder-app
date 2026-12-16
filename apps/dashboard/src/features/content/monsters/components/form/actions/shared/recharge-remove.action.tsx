import { OptionalDisclosureAction } from '@rpg/ui'
import { resolveOptionalDisclosureActions, useFieldControlSize } from '@rpg/ui/form'

import { useMonsterActionLimitedUseRechargeWrite } from './monster-action-recharge-write.client'

export function MonsterActionRechargeRemoveAction({ name }: { name: string }) {
  const controlSize = useFieldControlSize()
  const write = useMonsterActionLimitedUseRechargeWrite(name)
  const actions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: 'recharge',
  })

  return (
    <OptionalDisclosureAction
      action={actions.openAction}
      placement="inlineWithLabel"
      fieldSize={controlSize}
      aria-label={actions.openAccessibleName}
      onClick={() => write(undefined)}
    >
      {actions.openLabel}
    </OptionalDisclosureAction>
  )
}
