import { getSaveMechanicalDescriptor } from './save-mechanical-descriptor'

export function isMonsterFixedAreaSaveFamily(familyId: string | undefined): boolean {
  return (
    getSaveMechanicalDescriptor({
      namespace: 'monster-action',
      definitionId: 'save',
      familyId,
    })?.targeting === 'area-from-self'
  )
}

type MutableResolution = {
  selectionMode?: string
  target?: unknown
  origin?: unknown
  areaOfEffect?: unknown
  occupantRequirements?: unknown
}

/** Coerce a registered fixed-area save envelope toward `self` + area; drops creature targeting branches. */
export function coerceRegisteredFixedAreaSaveResolution<T extends MutableResolution>(
  resolution: T,
): T {
  const next = { ...resolution, selectionMode: 'self' as const }
  delete next.target
  delete next.origin
  return next
}
