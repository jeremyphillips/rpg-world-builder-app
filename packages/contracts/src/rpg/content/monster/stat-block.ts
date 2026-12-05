import { z } from 'zod'

import { overlayAtomic } from '../lib/system-overlay/annotate'
import { creatureStatBlockHitPointsSchema } from '../creature'
import { FIXED_AC_OFFSET_MIN } from '../../vocab/mechanics/armor-class-scale'

export const monsterArmorClassSchema = overlayAtomic(
  z.object({
    naturalArmorBonus: z.number().int().min(1).optional(),
    /** Protection offset for a fixed override. Minimum -10; no maximum. */
    fixedAcOffset: z.number().int().min(FIXED_AC_OFFSET_MIN).optional(),
  }),
  'armor class options replace wholesale',
)

export const monsterHitPointsSchema = overlayAtomic(
  z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('hit-dice'), count: z.number().int().min(1) }),
    creatureStatBlockHitPointsSchema.extend({ kind: z.literal('fixed') }),
  ]),
  'hit point stat block replaces wholesale',
)
