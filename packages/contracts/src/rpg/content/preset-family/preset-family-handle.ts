import { AcquisitionSelection } from './acquisition-selection'
import { buildPresetFamilyHandle, type PresetFamilyHandle } from './define-family'
import {
  getFlatRecognizedPreset,
  getRegisteredMechanicalDefinition,
  listRegisteredDefinitions,
  type MechanicalDefinitionNamespace,
} from './mechanical-definition-registry'
import type { PresetFamilyRegistration } from './preset-family-types'

const MECHANICAL_NAMESPACES: readonly MechanicalDefinitionNamespace[] = [
  'creature-trait',
  'monster-action',
]

type RegisteredFamilyMatch = {
  namespace: MechanicalDefinitionNamespace
  definitionId: string
  registration: PresetFamilyRegistration
  handle: PresetFamilyHandle<string>
}

function findRegisteredPresetFamilyMatches(familyId: string): RegisteredFamilyMatch[] {
  const matches: RegisteredFamilyMatch[] = []
  for (const namespace of MECHANICAL_NAMESPACES) {
    for (const definition of listRegisteredDefinitions({ namespace })) {
      const registration = definition.families.get(familyId)
      if (!registration) continue
      matches.push({
        namespace,
        definitionId: definition.definitionId,
        registration,
        handle: buildPresetFamilyHandle(registration, definition.acquisitionTarget),
      })
    }
  }
  return matches
}

function assertSinglePresetFamilyMatch(
  familyId: string,
  matches: readonly RegisteredFamilyMatch[],
): void {
  if (matches.length > 1) {
    const locations = matches.map((row) => `${row.namespace}:${row.definitionId}`).join(', ')
    throw new Error(
      `Preset family id "${familyId}" is registered on multiple definitions: ${locations}.`,
    )
  }
}

export function getRegisteredPresetFamilyRegistration(
  familyId: string,
): PresetFamilyRegistration | undefined {
  const matches = findRegisteredPresetFamilyMatches(familyId)
  if (matches.length === 0) return undefined
  assertSinglePresetFamilyMatch(familyId, matches)
  return matches[0]?.registration
}

export function getRegisteredPresetFamilyHandle(
  familyId: string,
): PresetFamilyHandle<string> | undefined {
  const matches = findRegisteredPresetFamilyMatches(familyId)
  if (matches.length === 0) return undefined
  assertSinglePresetFamilyMatch(familyId, matches)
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
