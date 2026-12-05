const FIXED_AREA_SAVE_FAMILIES = new Set<string>()

/** Records that a save preset family authors area-from-self only (not on `PresetFamilyRegistration`). */
export function registerFixedAreaSaveFamily(familyId: string): void {
  if (!familyId.trim()) {
    throw new Error('Fixed-area save family id is required.')
  }
  FIXED_AREA_SAVE_FAMILIES.add(familyId)
}

export function isFixedAreaSaveFamily(familyId: string | undefined): boolean {
  if (!familyId) return false
  return FIXED_AREA_SAVE_FAMILIES.has(familyId)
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
