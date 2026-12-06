export type RegisteredIdentitySource =
  | 'definition'
  | 'family'
  | 'recognized-preset'
  | 'unresolved-definition'
  | 'unresolved-preset'
  | 'unresolved-family'
import {
  getFlatRecognizedPreset,
  getPresetFamily,
  listPresetFamilies,
} from './mechanical-definition-registry'
import {
  getRegisteredDefinitionLabel,
  getRegisteredMechanicalDefinition,
  type RegisteredDefinitionKey,
  type StoredMechanicalIdentityFields,
} from './mechanical-definition-registry'

export type RegisteredIdentityResolution = {
  /** Base label from registry lookup; empty when definition is unknown. */
  defaultLabel: string
  source: RegisteredIdentitySource
}

/** Single registry lookup for stored mechanical identity fields. */
export function readRegisteredIdentity(
  key: RegisteredDefinitionKey,
  fields: StoredMechanicalIdentityFields,
): RegisteredIdentityResolution {
  const definition = getRegisteredMechanicalDefinition(key.namespace, key.definitionId)
  if (!definition) {
    return {
      defaultLabel: '',
      source: 'unresolved-definition',
    }
  }

  const definitionLabel = definition.label
  const registryDefinitionId = key.definitionId
  const { familyId, recognizedPresetId } = fields

  if (familyId && !getPresetFamily(key.namespace, registryDefinitionId, familyId)) {
    return {
      defaultLabel: definitionLabel,
      source: 'unresolved-family',
    }
  }

  if (familyId && recognizedPresetId) {
    const family = getPresetFamily(key.namespace, registryDefinitionId, familyId)
    if (!family) {
      return {
        defaultLabel: definitionLabel,
        source: 'unresolved-family',
      }
    }
    const preset = family.presets.find((row) => row.id === recognizedPresetId)
    if (!preset) {
      return {
        defaultLabel: family.label,
        source: 'unresolved-preset',
      }
    }
    return {
      defaultLabel: preset.label,
      source: 'recognized-preset',
    }
  }

  if (familyId) {
    const family = getPresetFamily(key.namespace, registryDefinitionId, familyId)
    if (!family) {
      return {
        defaultLabel: definitionLabel,
        source: 'unresolved-family',
      }
    }
    return {
      defaultLabel: family.label,
      source: 'family',
    }
  }

  if (recognizedPresetId) {
    const flat = getFlatRecognizedPreset(key.namespace, registryDefinitionId, recognizedPresetId)
    if (flat) {
      return {
        defaultLabel: flat.label,
        source: 'recognized-preset',
      }
    }
    for (const family of listPresetFamilies(key.namespace, registryDefinitionId)) {
      const preset = family.presets.find((row) => row.id === recognizedPresetId)
      if (preset) {
        return {
          defaultLabel: preset.label,
          source: 'recognized-preset',
        }
      }
    }
    return {
      defaultLabel: definitionLabel,
      source: 'unresolved-preset',
    }
  }

  return {
    defaultLabel: definitionLabel,
    source: 'definition',
  }
}

export function registeredDefinitionLabel(key: RegisteredDefinitionKey): string | undefined {
  return getRegisteredDefinitionLabel(key.namespace, key.definitionId)
}
