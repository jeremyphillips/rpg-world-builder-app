import { z } from 'zod'

import {
  attachEnvelopePublishRefines,
  resolutionAutomaticMethodSchema,
  resolutionEnvelopePublishFields,
  resolutionSavingThrowMethodSchema,
} from '../../lib/resolution/envelope/schema'
import { type saveMethodDcSourceSchema } from '../../lib/saving-throw/schema'
import { spellApplicationPatternSchema } from './application-pattern'
import { spellResolutionProgressionSchema } from './progression/schema'
import { validateSpellResolutionProgression } from './progression/validation'
import type { SpellResolutionValidationInput } from './validation-input'
import { SPELL_RESOLUTION_ATTACK_TYPES } from './vocab'

const spellResolutionAttackMethodSchema = z
  .object({
    kind: z.literal('attack'),
    attackType: z.enum(SPELL_RESOLUTION_ATTACK_TYPES),
  })
  .strict()

export const spellResolutionMethodSchema = z.discriminatedUnion('kind', [
  spellResolutionAttackMethodSchema,
  resolutionSavingThrowMethodSchema,
  resolutionAutomaticMethodSchema,
])

export type SpellResolutionMethod = z.infer<typeof spellResolutionMethodSchema>

const spellResolutionObjectSchema = z
  .object({
    ...resolutionEnvelopePublishFields(spellResolutionMethodSchema),
    applicationPattern: spellApplicationPatternSchema.optional(),
    progression: spellResolutionProgressionSchema.optional(),
  })
  .strict()

export const spellResolutionSchema = attachEnvelopePublishRefines(
  spellResolutionObjectSchema,
).superRefine((value, ctx) => {
  const row = value as SpellResolutionValidationInput & {
    progression?: SpellResolutionValidationInput['progression']
  }
  if (!row.progression) return
  validateSpellResolutionProgression(row, row.progression, ctx)
})

export type SpellResolution = z.infer<typeof spellResolutionSchema>

/** Spell saves always use the caster's spell save DC at publish time. */
export const SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE = {
  kind: 'caster',
} as const satisfies z.infer<typeof saveMethodDcSourceSchema>

export type { SpellResolutionValidationInput } from './validation-input'

export { validateSpellResolutionReferences } from './validate-references'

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
