import type {
  FlatRecognizedPresetRegistration,
  PresetFamilyRegistration,
} from './preset-family-types'

const FAMILIES_BY_DEFINITION = new Map<string, Map<string, PresetFamilyRegistration>>()
const FLAT_PRESETS_BY_DEFINITION = new Map<string, Map<string, FlatRecognizedPresetRegistration>>()

export function registerPresetFamily(definitionId: string, family: PresetFamilyRegistration): void {
  let families = FAMILIES_BY_DEFINITION.get(definitionId)
  if (!families) {
    families = new Map()
    FAMILIES_BY_DEFINITION.set(definitionId, families)
  }
  if (families.has(family.id)) {
    throw new Error(`Duplicate family id "${family.id}" on definition "${definitionId}".`)
  }
  families.set(family.id, family)
}

export function registerFlatPreset(
  definitionId: string,
  preset: FlatRecognizedPresetRegistration,
): void {
  let presets = FLAT_PRESETS_BY_DEFINITION.get(definitionId)
  if (!presets) {
    presets = new Map()
    FLAT_PRESETS_BY_DEFINITION.set(definitionId, presets)
  }
  if (presets.has(preset.id)) {
    throw new Error(`Duplicate flat preset id "${preset.id}" on definition "${definitionId}".`)
  }
  presets.set(preset.id, preset)
}

export function getPresetFamily(
  definitionId: string,
  familyId: string,
): PresetFamilyRegistration | undefined {
  return FAMILIES_BY_DEFINITION.get(definitionId)?.get(familyId)
}

export function getFlatRecognizedPreset(
  definitionId: string,
  recognizedPresetId: string,
): FlatRecognizedPresetRegistration | undefined {
  return FLAT_PRESETS_BY_DEFINITION.get(definitionId)?.get(recognizedPresetId)
}

export function listPresetFamilies(definitionId: string): readonly PresetFamilyRegistration[] {
  const families = FAMILIES_BY_DEFINITION.get(definitionId)
  if (!families) return []
  return [...families.values()]
}

export function isRegisteredFamily(definitionId: string, familyId: string): boolean {
  return FAMILIES_BY_DEFINITION.get(definitionId)?.has(familyId) ?? false
}

export function isRegisteredFlatPreset(definitionId: string, presetId: string): boolean {
  return FLAT_PRESETS_BY_DEFINITION.get(definitionId)?.has(presetId) ?? false
}

export function resolveRegisteredPresetLabel(
  definitionId: string,
  familyId: string | undefined,
  recognizedPresetId: string | undefined,
): { familyLabel?: string; presetLabel?: string; fallbackLabel: string } | undefined {
  if (familyId) {
    const family = getPresetFamily(definitionId, familyId)
    if (!family) return undefined
    const preset = recognizedPresetId
      ? family.presets.find((row) => row.id === recognizedPresetId)
      : undefined
    return {
      familyLabel: family.label,
      presetLabel: preset?.label,
      fallbackLabel: family.label,
    }
  }
  if (recognizedPresetId) {
    const flat = getFlatRecognizedPreset(definitionId, recognizedPresetId)
    if (!flat) return undefined
    return { presetLabel: flat.label, fallbackLabel: flat.label }
  }
  return undefined
}
