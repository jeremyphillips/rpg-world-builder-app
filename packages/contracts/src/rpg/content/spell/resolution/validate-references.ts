import type { z } from 'zod'

import { validateSpellResolutionProgression } from './progression/validation'
import type { SpellResolutionValidationInput } from './validation-input'

export function validateSpellResolutionReferences(
  resolution: SpellResolutionValidationInput,
  ctx: z.RefinementCtx,
): void {
  if (resolution.progression) {
    validateSpellResolutionProgression(resolution, resolution.progression, ctx)
  }
}
