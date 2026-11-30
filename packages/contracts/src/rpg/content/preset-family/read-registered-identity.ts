import type { IdentityResolution } from '../../primitives/identity/identity-resolution'
import { identityResolved } from '../../primitives/identity/identity-resolution'
import { getFlatRecognizedPreset, getPresetFamily } from './mechanical-definition-registry'
import {
  getRegisteredDefinitionLabel,
  getRegisteredMechanicalDefinition,
  type RegisteredDefinitionKey,
  type StoredMechanicalIdentityFields,
} from './mechanical-definition-registry'

export type RegisteredIdentityResolution = {
  identityStatus: IdentityResolution
  /** Base label from registry lookup; empty when definition is unknown. */
  defaultLabel: string
  source: import('../../primitives/identity/resolved-display-name').DisplayNameSource
}

/** Single registry lookup for stored mechanical identity fields. */
export function readRegisteredIdentity(
  key: RegisteredDefinitionKey,
  fields: StoredMechanicalIdentityFields,
): RegisteredIdentityResolution {
  const definition = getRegisteredMechanicalDefinition(key.namespace, key.definitionId)
  if (!definition) {
    return {
      identityStatus: { status: 'unresolved-definition' },
      defaultLabel: '',
      source: 'unresolved-definition',
    }
  }

  const definitionLabel = definition.label
  const registryDefinitionId = key.definitionId
  const { familyId, recognizedPresetId } = fields

  if (familyId && !getPresetFamily(key.namespace, registryDefinitionId, familyId)) {
    return {
      identityStatus: { status: 'unresolved-family' },
      defaultLabel: definitionLabel,
      source: 'unresolved-preset',
    }
  }

  if (familyId && recognizedPresetId) {
    const family = getPresetFamily(key.namespace, registryDefinitionId, familyId)
    if (!family) {
      return {
        identityStatus: { status: 'unresolved-family' },
        defaultLabel: definitionLabel,
        source: 'unresolved-preset',
      }
    }
    const preset = family.presets.find((row) => row.id === recognizedPresetId)
    if (!preset) {
      return {
        identityStatus: { status: 'unresolved-preset' },
        defaultLabel: family.label,
        source: 'unresolved-preset',
      }
    }
    return {
      identityStatus: identityResolved('recognized-preset'),
      defaultLabel: preset.label,
      source: 'recognized-preset',
    }
  }

  if (familyId) {
    const family = getPresetFamily(key.namespace, registryDefinitionId, familyId)
    if (!family) {
      return {
        identityStatus: { status: 'unresolved-family' },
        defaultLabel: definitionLabel,
        source: 'unresolved-preset',
      }
    }
    return {
      identityStatus: identityResolved('family'),
      defaultLabel: family.label,
      source: 'family',
    }
  }

  if (recognizedPresetId) {
    const flat = getFlatRecognizedPreset(key.namespace, registryDefinitionId, recognizedPresetId)
    if (!flat) {
      return {
        identityStatus: { status: 'unresolved-preset' },
        defaultLabel: definitionLabel,
        source: 'unresolved-preset',
      }
    }
    return {
      identityStatus: identityResolved('flat-preset'),
      defaultLabel: flat.label,
      source: 'recognized-preset',
    }
  }

  return {
    identityStatus: identityResolved('definition'),
    defaultLabel: definitionLabel,
    source: 'definition',
  }
}

export function registeredDefinitionLabel(key: RegisteredDefinitionKey): string | undefined {
  return getRegisteredDefinitionLabel(key.namespace, key.definitionId)
}
