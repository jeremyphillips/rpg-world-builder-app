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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export type PersistAuthoringRollDraftOptions = {
  /** Keeps an opened override shell as `{}` when the parse is empty. */
  keepEmptyObject?: boolean
}

/** Prepared-write draft shape for one authoring roll field (weapon damage draft contract). */
export function persistAuthoringRollDraft(
  value: unknown,
  options?: PersistAuthoringRollDraftOptions,
): RollValue | AuthoringRollPartial | Record<string, never> | undefined {
  if (value !== undefined && value !== null && !isRecord(value)) {
    return undefined
  }

  const parsed = parseAuthoringRoll(value)
  switch (parsed.outcome) {
    case 'complete':
    case 'partial':
      return parsed.value
    case 'empty':
      if (options?.keepEmptyObject && isRecord(value)) return {}
      return undefined
    case 'malformed':
      return isRecord(value) ? value : undefined
  }
}

/** Normalizes form roll paths to complete `RollValue`, partial draft shape, or undefined. */
export function normalizeRollFormValue(
  roll: RollFormShape | undefined,
): RollValue | AuthoringRollPartial | undefined {
  const persisted = persistAuthoringRollDraft(roll)
  if (persisted === undefined || Object.keys(persisted).length === 0) return undefined
  return persisted as RollValue | AuthoringRollPartial
}

/** True when authoring input parses to a complete domain roll. */
export function isCompleteAuthoringRoll(value: unknown): boolean {
  return parseAuthoringRoll(value).outcome === 'complete'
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
