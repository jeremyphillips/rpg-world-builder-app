import type {
  AttackOnHitDraft,
  EquipmentInstance,
  EquipmentMagicPropertyEntry,
} from '@rpg/contracts'

import { hydrateOnHitEffects } from '../../../lib/forms/mechanics/effects/hydrate-effect-end-authoring'

export type PropertyOnHitFormValues = {
  onHit?: AttackOnHitDraft
}

function findPresetMagicProperty(
  magicProperties: readonly EquipmentMagicPropertyEntry[] | undefined,
  propertyId: string,
): Extract<EquipmentMagicPropertyEntry, { kind: 'preset' }> | undefined {
  return magicProperties?.find(
    (row): row is Extract<EquipmentMagicPropertyEntry, { kind: 'preset' }> =>
      row.kind === 'preset' && row.propertyId === propertyId,
  )
}

export function hydratePropertyOnHitFormValues(
  sessionDraft: EquipmentInstance,
  propertyId: string,
): PropertyOnHitFormValues {
  const entry = findPresetMagicProperty(sessionDraft.magicProperties, propertyId)
  if (!entry?.onHit) return {}
  return hydrateOnHitEffects({ onHit: entry.onHit })
}
