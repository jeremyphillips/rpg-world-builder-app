import { useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'

/** Clears persisted-mixed reconciliation once the author selects a weapon proficiency mode. */
export function MonsterWeaponProficiencyReconciliationField() {
  const form = useFormContext<MonsterFormValues>()
  const pending = useWatch<MonsterFormValues, 'weaponProficiencyReconciliationPending'>({
    name: 'weaponProficiencyReconciliationPending',
  })

  useEffect(() => {
    if (!pending) return undefined

    const subscription = form.watch((_values, { name, type }) => {
      if (type !== 'change' || name !== 'weaponProficiencyMode') return
      form.setValue('weaponProficiencyReconciliationPending', false, { shouldValidate: true })
    })

    return () => subscription.unsubscribe()
  }, [form, pending])

  return null
}
