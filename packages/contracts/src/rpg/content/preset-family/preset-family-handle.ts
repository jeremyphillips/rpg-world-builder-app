import { AcquisitionSelection } from './acquisition-selection'
import { buildPresetFamilyHandle, type PresetFamilyHandle } from './define-family'
import {
  getFlatRecognizedPreset,
  getRegisteredMechanicalDefinition,
  listRegisteredDefinitions,
  type MechanicalDefinitionNamespace,
} from './mechanical-definition-registry'

const MECHANICAL_NAMESPACES: readonly MechanicalDefinitionNamespace[] = [
  'creature-trait',
  'monster-action',
]

type RegisteredFamilyMatch = {
  namespace: MechanicalDefinitionNamespace
  definitionId: string
  handle: PresetFamilyHandle<string>
}

export function getRegisteredPresetFamilyHandle(
  familyId: string,
): PresetFamilyHandle<string> | undefined {
  const matches: RegisteredFamilyMatch[] = []

  for (const namespace of MECHANICAL_NAMESPACES) {
    for (const definition of listRegisteredDefinitions({ namespace })) {
      const registration = definition.families.get(familyId)
      if (!registration) continue
      matches.push({
        namespace,
        definitionId: definition.definitionId,
        handle: buildPresetFamilyHandle(registration, definition.acquisitionTarget),
      })
    }
  }

  if (matches.length === 0) return undefined
  if (matches.length > 1) {
    const locations = matches.map((row) => `${row.namespace}:${row.definitionId}`).join(', ')
    throw new Error(
      `Preset family id "${familyId}" is registered on multiple definitions: ${locations}.`,
    )
  }
  return matches[0]?.handle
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
