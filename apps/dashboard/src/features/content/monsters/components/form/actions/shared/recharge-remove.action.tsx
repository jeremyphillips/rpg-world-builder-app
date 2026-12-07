import { OptionalDisclosureAction } from '@rpg/ui'
import { resolveOptionalDisclosureActions } from '@rpg/ui/form'

import { useMonsterActionLimitedUseRechargeWrite } from './monster-action-recharge-write.client'

export function MonsterActionRechargeRemoveAction({ name }: { name: string }) {
  const write = useMonsterActionLimitedUseRechargeWrite(name)
  const actions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: 'recharge',
  })

  return (
    <OptionalDisclosureAction
      action={actions.openAction}
      placement="inlineWithLabel"
      aria-label={actions.openAccessibleName}
      onClick={() => write(undefined)}
    >
      {actions.openLabel}
    </OptionalDisclosureAction>
  )
}
