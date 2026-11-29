import {
  dieFaceSchema,
  joinSignedRollFlat,
  parseAuthoringRoll,
  ROLL_FLAT_OPERATORS,
  splitSignedRollFlat,
  type AuthoringRollPartial,
  type RollFlatOperator,
  type RollValue,
} from '@rpg/contracts'
import { z } from 'zod'

export { ROLL_FLAT_OPERATORS, type RollFlatOperator }
export { isRollFlatAmountPresent, joinSignedRollFlat, splitSignedRollFlat } from '@rpg/contracts'

/** Zod schema for in-progress roll objects in equipment and spell effect forms. */
export const rollFormObjectSchema = z.object({
  dice: z
    .object({
      count: z.coerce.number().int().min(1).optional(),
      faces: dieFaceSchema.optional(),
    })
    .optional(),
  flatOperator: z.enum(ROLL_FLAT_OPERATORS).optional(),
  flatAmount: z.coerce.number().int().min(0).optional(),
})

/** Permissive in-progress RollValue shape bound by roll form atoms. */
export type RollFormShape = z.infer<typeof rollFormObjectSchema> & {
  /** Contract passthrough when rows are copied before split (normalized via join/split). */
  flat?: number
}

/** Normalizes form roll paths to complete `RollValue`, partial draft shape, or undefined. */
export function normalizeRollFormValue(
  roll: RollFormShape | undefined,
): RollValue | AuthoringRollPartial | undefined {
  const parsed = parseAuthoringRoll(roll)
  switch (parsed.outcome) {
    case 'complete':
      return parsed.value
    case 'partial':
      return parsed.value
    case 'empty':
    case 'malformed':
      return undefined
  }
}

/** Maps contract roll to form field shape for entity → form round-trips. */
export function rollToFormShape(roll: RollValue | undefined): RollFormShape | undefined {
  if (!roll) return undefined

  const { flatOperator, flatAmount } = splitSignedRollFlat(roll.flat)

  return {
    ...(roll.dice ? { dice: { count: roll.dice.count, faces: roll.dice.faces } } : {}),
    ...(roll.flat !== undefined ? { flatOperator, flatAmount } : {}),
  }
}
