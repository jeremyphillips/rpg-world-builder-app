import { z } from 'zod'

import { resolutionTargetRequirementsSchema } from '../../../lib/resolution/requirements/target-requirements'

export type MonsterActionMode = 'published' | 'draft'

export const PARRY_AC_BONUS_MIN = 1
export const PARRY_AC_BONUS_MAX = 10
export const PARRY_AC_BONUS_DEFAULT = 2

export const parryAcBonusSchema = z
  .number()
  .int()
  .min(PARRY_AC_BONUS_MIN, 'AC bonus must be at least 1.')
  .max(PARRY_AC_BONUS_MAX, 'AC bonus cannot exceed 10.')

export const NATURAL_WEAPON_PROPERTIES = ['finesse'] as const

export const naturalWeaponPropertySchema = z.enum(NATURAL_WEAPON_PROPERTIES)

export const attackModes = ['melee', 'ranged'] as const

export {
  multiattackDraftStepSchema,
  multiattackPublishedStepSchema,
  multiattackAttackGroupDraftSchema,
  multiattackAttackGroupPublishedSchema,
  multiattackReplacementDraftSchema,
  multiattackReplacementSchema,
  multiattackAlternativeDraftSchema,
  multiattackAlternativePublishedSchema,
  isMultiattackAttackGroup,
  isMultiattackUseClause,
  type MultiattackAttackGroup,
  type MultiattackUseSingle,
  type MultiattackUseChoice,
  type MultiattackPublishedStep,
  type MultiattackDraftStep,
  type MultiattackReplacement,
  type MultiattackAlternative,
} from '../multiattack/multiattack-schemas'

export const positiveWholeFeetSchema = z.number().int().min(1)

export const bonusTeleportPassengerSchema = z.object({
  withinFeet: positiveWholeFeetSchema.optional(),
  requirements: resolutionTargetRequirementsSchema.optional(),
})

export type BonusTeleportPassenger = z.infer<typeof bonusTeleportPassengerSchema>
