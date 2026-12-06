import { z } from 'zod'

import { positivePassageDistanceSchema } from '../../../../primitives/units'

/** Minimum passage width for elemental-form and flexible-form presets (default 1 inch). */
export const traitPresetPassageWidthField = positivePassageDistanceSchema.default({
  value: 1,
  unit: 'in',
})

export const traitPresetPassageWidthDraftField = z.unknown().optional()
