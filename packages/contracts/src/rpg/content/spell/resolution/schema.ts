import type { z } from 'zod'

import { saveMethodDcSourceSchema } from '../../lib/saving-throw/schema'

export {
  spellResolutionSchema,
  spellResolutionMethodSchema,
  type SpellResolution,
  type SpellResolutionMethod,
} from '../../lib/resolution/schema'

export {
  spellApplicationPatternFixedCountSchema,
  spellApplicationPatternProjectilesSchema,
  spellApplicationPatternSchema,
  spellApplicationPatternUnitLabelSchema,
  type SpellApplicationPattern,
  type SpellApplicationPatternFixedCount,
  type SpellApplicationPatternProjectiles,
  type SpellApplicationPatternUnitLabel,
} from './application-pattern'

/** Spell saves always use the caster's spell save DC at publish time. */
export const SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE = {
  kind: 'caster',
} as const satisfies z.infer<typeof saveMethodDcSourceSchema>

export type { SpellResolutionValidationInput } from './validation-input'

export { validateSpellResolutionReferences } from './validate-references'
