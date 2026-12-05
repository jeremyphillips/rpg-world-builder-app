import { AcquisitionSelection } from './acquisition-selection'
import { buildPresetFamilyHandle, type PresetFamilyHandle } from './define-family'
import {
  getFlatRecognizedPreset,
  getRegisteredMechanicalDefinition,
  type MechanicalDefinitionNamespace,
} from './mechanical-definition-registry'

export function getPresetFamilyOffer(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): PresetFamilyHandle<string> | undefined {
  const definition = getRegisteredMechanicalDefinition(namespace, definitionId)
  const registration = definition?.families.get(familyId)
  if (!definition || !registration) return undefined
  return buildPresetFamilyHandle(registration, definition.acquisitionTarget, {
    namespace,
    definitionId,
  })
}

export function getRegisteredFlatPresetSelection(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  presetId: string,
): AcquisitionSelection | undefined {
  const definition = getRegisteredMechanicalDefinition(namespace, definitionId)
  const preset = getFlatRecognizedPreset(namespace, definitionId, presetId)
  if (!definition || !preset) return undefined
  return new AcquisitionSelection({
    target: definition.acquisitionTarget,
    recognizedPresetId: preset.id,
    draftConfig: preset.publishConfig,
  })
}
