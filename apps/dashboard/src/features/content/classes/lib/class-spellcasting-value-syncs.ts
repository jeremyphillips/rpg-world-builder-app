import type { FormValueSync } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import type { ClassFormValues } from './class-form-fields'
import {
  findSpellcastingFeatureIndex,
  reconcileSpellcastingGrantingFeatureForSlotProgression,
  reconcileSpellcastingOnEnable,
  removeSpellcastingFromFormValues,
  type SpellcastingLifecycleContext,
} from './class-spellcasting-lifecycle'

function spellcastingLifecycleContext(
  ctx?: ContentFormCtx,
): SpellcastingLifecycleContext | undefined {
  if (!ctx?.spellcastingProgression) return undefined
  return { spellcastingProgression: ctx.spellcastingProgression }
}

export function buildClassSpellcastingValueSyncs(ctx?: ContentFormCtx): FormValueSync[] {
  const lifecycleContext = spellcastingLifecycleContext(ctx)

  return [
    {
      dependsOn: ['hasSpellcasting'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('hasSpellcasting')) return undefined
        const formValues = values as ClassFormValues
        if (formValues.hasSpellcasting) {
          return reconcileSpellcastingOnEnable(formValues, lifecycleContext)
        }
        return removeSpellcastingFromFormValues(formValues)
      },
    },
    {
      dependsOn: ['spellcasting.slotProgressionId'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('spellcasting.slotProgressionId')) return undefined
        return reconcileSpellcastingGrantingFeatureForSlotProgression(
          values as ClassFormValues,
          lifecycleContext,
        )
      },
    },
    {
      dependsOn: ['features'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('features')) return undefined
        const formValues = values as ClassFormValues
        if (!formValues.hasSpellcasting) return undefined
        if (findSpellcastingFeatureIndex(formValues.features) !== -1) return undefined
        return { hasSpellcasting: false, spellcasting: undefined }
      },
    },
  ]
}
