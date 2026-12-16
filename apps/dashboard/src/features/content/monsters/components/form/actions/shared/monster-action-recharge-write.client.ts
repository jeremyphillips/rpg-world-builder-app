import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'

import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'
import type { rechargeValueFromRaw } from '../../../../lib/actions/recharge/monster-action-recharge'

export function useMonsterActionLimitedUseRechargeWrite(name: string) {
  const form = useFormContext()
  const { setValue } = form

  useEffect(() => {
    form.register(name as never, { shouldUnregister: false })
  }, [form, name])

  return (next: ReturnType<typeof rechargeValueFromRaw>) => {
    if (next === 'unchanged') return
    setValue(name as never, next as never, MONSTER_FORM_WRITE_OPTIONS)
    if (!next) return
    setValue(`${name}.count` as never, undefined as never, MONSTER_FORM_WRITE_OPTIONS)
    setValue(`${name}.recovery` as never, undefined as never, MONSTER_FORM_WRITE_OPTIONS)
  }
}
