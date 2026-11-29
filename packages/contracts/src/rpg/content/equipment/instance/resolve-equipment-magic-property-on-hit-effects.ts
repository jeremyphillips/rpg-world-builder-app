import type { OrderedEffect } from '../../../primitives/mechanics/ordered-effect'
import { orderedEffectSchema } from '../../../primitives/mechanics/ordered-effect'
import { isConfigurableOnHitMagicProperty } from './magic-property'
import type {
  ResolvedEquipmentMagicPropertyPreset,
  ResolvedEquipmentMagicProperties,
} from './resolve-equipment-magic-properties'

export type ResolvedEquipmentMagicPropertyOnHitEffect = {
  propertyId: string
  effect: OrderedEffect
}

function onHitEffectsForPreset(
  preset: ResolvedEquipmentMagicPropertyPreset,
): readonly unknown[] | undefined {
  const { entry, definition } = preset
  const onHit = isConfigurableOnHitMagicProperty(definition) ? entry.onHit : definition.onHit
  return onHit?.effects
}

/** Published on-hit rows for one applicable preset. Omits incomplete rows. */
export function resolveMagicPropertyPresetOnHitEffects(
  preset: ResolvedEquipmentMagicPropertyPreset,
): OrderedEffect[] {
  const rows = onHitEffectsForPreset(preset)
  if (!rows?.length) return []
  return rows.flatMap((row) => {
    const parsed = orderedEffectSchema.safeParse(row)
    return parsed.success ? [parsed.data] : []
  })
}

/**
 * Applicable preset on-hit effects in list order. Fixed presets use `definition.onHit`;
 * configurable presets use `entry.onHit`. Incomplete rows are omitted.
 */
export function resolveEquipmentMagicPropertyOnHitEffects(
  magic: ResolvedEquipmentMagicProperties,
): ResolvedEquipmentMagicPropertyOnHitEffect[] {
  return magic.resolved.flatMap((preset) => {
    const effects = resolveMagicPropertyPresetOnHitEffects(preset)
    return effects.map((effect) => ({ propertyId: preset.definition.id, effect }))
  })
}
