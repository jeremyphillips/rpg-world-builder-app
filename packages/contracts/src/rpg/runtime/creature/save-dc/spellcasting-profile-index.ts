import {
  resolveAbilityReference,
  type SpellcastingProfileIndex,
} from '../../../content/lib/ability-reference'
import type { SaveMethodDcSource } from '../../../content/lib/saving-throw/schema'
import type { Ability } from '../../../vocab/ability'

import type { SaveDcContext } from './resolve-save-dc'

export function spellcastingProfileIndexForContext(
  context: SaveDcContext,
): SpellcastingProfileIndex | undefined {
  return context.profileIndex
}

export function governingAbilityForSaveDcSource(
  dcSource: Extract<SaveMethodDcSource, { kind: 'ability' }>,
  context: SaveDcContext,
): Ability | undefined {
  const reference = dcSource.reference
  if (reference.kind === 'ability') return reference.ability
  const index = spellcastingProfileIndexForContext(context)
  if (!index) return undefined
  return resolveAbilityReference(reference, index)
}
