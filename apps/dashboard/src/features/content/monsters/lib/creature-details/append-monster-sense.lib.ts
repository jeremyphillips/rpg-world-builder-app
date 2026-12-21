import type { UseFormReturn } from 'react-hook-form'

import type { MonsterFormValues } from '../form/monster-form-values'

/** Appends a sense row with unset range — shared by manual combobox and recommendation routes. */
export function appendMonsterSense(
  form: Pick<UseFormReturn<MonsterFormValues>, 'setValue'>,
  senses: MonsterFormValues['senses'] | undefined,
  senseId: string,
): void {
  form.setValue('senses', [{ type: senseId }, ...(senses ?? [])], { shouldDirty: true })
}
