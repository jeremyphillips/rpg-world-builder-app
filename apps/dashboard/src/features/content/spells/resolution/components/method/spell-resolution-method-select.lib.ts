import type { ResolutionMethodOption } from '@rpg/contracts'

import type { ResolutionFormValues } from '../../lib/form/resolution-form-schema'

export function resolutionMethodOptionFromForm(
  resolution: ResolutionFormValues | undefined,
): ResolutionMethodOption {
  if (!resolution) return 'ranged-spell'
  if (resolution.methodKind === 'automatic') return 'automatic'
  if (resolution.methodKind === 'saving-throw') return 'saving-throw'
  return resolution.attackType ?? 'ranged-spell'
}
