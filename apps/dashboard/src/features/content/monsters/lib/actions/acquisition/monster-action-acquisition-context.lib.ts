import { resolveCreatureFormsContext } from '@rpg/contracts'

import type { MonsterFormValues } from '../../form/monster-form-values'

export function actionAcquisitionSectionRows(values: MonsterFormValues) {
  return {
    actions: values.actions ?? [],
    bonusActions: values.bonusActions ?? [],
    reactions: values.reactions ?? [],
    ...(values.legendaryActions
      ? { legendaryActions: { actions: values.legendaryActions.actions } }
      : {}),
  }
}

export function shapeShiftDisabledReason(values: MonsterFormValues): string | undefined {
  const formsContext = values.forms
    ? resolveCreatureFormsContext(values.forms, values.name)
    : undefined
  if (!formsContext) return 'Add forms before adding Shape-Shift.'
  if (formsContext.status !== 'complete') return 'Select the true form before adding Shape-Shift.'
  if (formsContext.alternateDestinations.length === 0) {
    return 'Add a form other than the true form before adding Shape-Shift.'
  }
  return undefined
}
