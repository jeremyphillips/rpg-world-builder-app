import type { SaveMethodDcSourceKind } from '../../../vocab/mechanics/save-method-dc-source'
import { registerFixedAreaSaveFamily } from './fixed-area-save-family'

export const CREATURE_AUTHORING_DC_MODES = [
  'fixed',
  'ability',
] as const satisfies readonly SaveMethodDcSourceKind[]

export type SaveMechanicalPresentation = 'envelope' | 'prose' | 'locked-sentence'

export type SaveMechanicalTargeting = 'segmented' | 'area-from-self'

export type SaveMechanicalEffectsCapability = 'damage-only' | 'unrestricted'

export type SaveMechanicalDescriptorNamespace = 'monster-action' | 'creature-trait'

export type SaveMechanicalDescriptor = {
  readonly presentation: SaveMechanicalPresentation
  readonly targeting: SaveMechanicalTargeting
  readonly effects: SaveMechanicalEffectsCapability
  readonly bindingPrefix: 'save' | 'resolution'
  readonly subjectNoun: 'monster' | 'creature'
  readonly dcModes?: readonly SaveMethodDcSourceKind[]
}

type SaveMechanicalDescriptorRegistration = SaveMechanicalDescriptor & {
  readonly namespace: SaveMechanicalDescriptorNamespace
  readonly definitionId: string
  readonly familyId?: string
}

const SAVE_MECHANICAL_DESCRIPTORS = new Map<string, SaveMechanicalDescriptor>()

function descriptorRegistryKey(input: {
  namespace: SaveMechanicalDescriptorNamespace
  definitionId: string
  familyId?: string
}): string {
  return `${input.namespace}:${input.definitionId}:${input.familyId ?? ''}`
}

/** Records save authoring presentation and targeting on a mechanical definition family. */
export function registerSaveMechanicalDescriptor(
  input: SaveMechanicalDescriptorRegistration,
): void {
  const { namespace, definitionId, familyId, ...descriptor } = input
  const key = descriptorRegistryKey({ namespace, definitionId, familyId })
  if (SAVE_MECHANICAL_DESCRIPTORS.has(key)) return
  SAVE_MECHANICAL_DESCRIPTORS.set(key, descriptor)
  if (descriptor.presentation !== 'envelope') return
  if (descriptor.targeting !== 'area-from-self') return
  const fixedAreaFamilyId = familyId ?? definitionId
  registerFixedAreaSaveFamily(fixedAreaFamilyId)
}

export function getSaveMechanicalDescriptor(input: {
  namespace: SaveMechanicalDescriptorNamespace
  definitionId: string
  familyId?: string
}): SaveMechanicalDescriptor | undefined {
  return SAVE_MECHANICAL_DESCRIPTORS.get(descriptorRegistryKey(input))
}

export function requireSaveMechanicalDescriptor(input: {
  namespace: SaveMechanicalDescriptorNamespace
  definitionId: string
  familyId?: string
}): SaveMechanicalDescriptor {
  const descriptor = getSaveMechanicalDescriptor(input)
  if (!descriptor) {
    const key = descriptorRegistryKey(input)
    throw new Error(`Missing save mechanical descriptor "${key}".`)
  }
  return descriptor
}
