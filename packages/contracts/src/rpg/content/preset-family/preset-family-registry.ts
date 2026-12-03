import type { MechanicalDefinitionNamespace } from './mechanical-definition-registry'
import {
  getFlatRecognizedPreset as getFlatRecognizedPresetFromStore,
  getPresetFamily as getPresetFamilyFromStore,
  isRegisteredFamily as isRegisteredFamilyFromStore,
  isRegisteredFlatPreset as isRegisteredFlatPresetFromStore,
  listPresetFamilies as listPresetFamiliesFromStore,
  registerFlatPreset as registerFlatPresetOnDefinition,
  registerPresetFamily as registerPresetFamilyOnDefinition,
} from './mechanical-definition-registry'
import type {
  FlatRecognizedPresetRegistration,
  PresetFamilyRegistration,
} from './preset-family-types'

export function registerPresetFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  family: PresetFamilyRegistration,
): void {
  registerPresetFamilyOnDefinition(namespace, definitionId, family)
}

export function registerFlatPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  preset: FlatRecognizedPresetRegistration,
): void {
  registerFlatPresetOnDefinition(namespace, definitionId, preset)
}

export function getPresetFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): PresetFamilyRegistration | undefined {
  return getPresetFamilyFromStore(namespace, definitionId, familyId)
}

export function getFlatRecognizedPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  recognizedPresetId: string,
): FlatRecognizedPresetRegistration | undefined {
  return getFlatRecognizedPresetFromStore(namespace, definitionId, recognizedPresetId)
}

export function listPresetFamilies(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
): readonly PresetFamilyRegistration[] {
  return listPresetFamiliesFromStore(namespace, definitionId)
}

export function isRegisteredFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): boolean {
  return isRegisteredFamilyFromStore(namespace, definitionId, familyId)
}

export function isRegisteredFlatPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  presetId: string,
): boolean {
  return isRegisteredFlatPresetFromStore(namespace, definitionId, presetId)
}
