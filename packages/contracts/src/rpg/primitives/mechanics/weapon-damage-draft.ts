import { z } from 'zod'

import { dieFaceSchema } from '../dice'
import { overlayAtomic } from '../overlay/annotate'
import { ROLL_FLAT_OPERATORS } from './roll-form-flat'

/**
 * Draft weapon damage. Partial dice are kept; empty rolls are not rejected.
 * Publish still uses {@link rollSchema} from `./roll`.
 */
export const weaponDamageDraftSchema = overlayAtomic(
  z.object({
    dice: overlayAtomic(
      z
        .object({
          count: z.number().int().min(1).optional(),
          faces: dieFaceSchema.optional(),
        })
        .optional(),
      'draft weapon damage dice',
    ),
    flat: z.number().int().optional(),
    flatOperator: z.enum(ROLL_FLAT_OPERATORS).optional(),
    flatAmount: z.number().int().min(0).optional(),
  }),
  'draft weapon damage roll',
)
