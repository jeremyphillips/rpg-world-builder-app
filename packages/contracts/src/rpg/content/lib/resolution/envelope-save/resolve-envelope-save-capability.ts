import {
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptorKey,
} from './save-mechanical-descriptor'
import { envelopeSaveTargetingBinding } from './save-targeting-binding'

/** Resolves the mechanics available to the editor for a scoped Save attachment. */
export function resolveEnvelopeSaveCapability(input: SaveMechanicalDescriptorKey) {
  const descriptor = requireSaveMechanicalDescriptor(input)
  if (descriptor.presentation !== 'envelope') {
    throw new Error(`Save definition "${input.definitionId}" uses locked sentence authoring.`)
  }
  return {
    fieldRoot: descriptor.bindingPrefix,
    targeting: envelopeSaveTargetingBinding(descriptor),
    dcModes: descriptor.dcModes ?? [],
    effectsCapability: descriptor.effects,
  }
}
