import { z } from 'zod'

import { formatLimitedUseNotation } from '../../../primitives/limited-use'
import { restLimitedUseSchema, type RestLimitedUse } from '../../../primitives/limited-use'
import { formatLightExposureInPhrase } from '../../../primitives/light-exposure'
import {
  CREATURE_ROLL_ADJUSTMENT_MODE_ENTRIES,
  creatureEffectCircumstanceSchema,
  creatureRollAdjustmentModeSchema,
  type CreatureEffectCircumstance,
} from '../../../vocab/creature-effect'
import { getEffectConditionLabel } from '../../../vocab/effect-condition'
import {
  creatureRollTargetListSchema,
  creatureRollTargetSchema,
  formatCreatureRollTargetList,
  sortCreatureRollTargetsByVocabulary,
  type CreatureRollTarget,
} from '../profile/roll-target-list'

// ---------------------------------------------------------------------------
// Creature effect payloads. Grant rows wrap these shapes; named traits compose
// them. Evaluation against a live roll is deferred until a roll consumer exists.
// ---------------------------------------------------------------------------

export { creatureRollTargetSchema, type CreatureRollTarget }

export const creatureRollAdjustmentSchema = z.object({
  mode: creatureRollAdjustmentModeSchema,
  rolls: creatureRollTargetListSchema,
  circumstance: creatureEffectCircumstanceSchema.optional(),
})

export type CreatureRollAdjustment = z.infer<typeof creatureRollAdjustmentSchema>

export const creatureSaveOutcomeOverrideSchema = z.object({
  outcome: z.literal('success'),
  limitedUse: restLimitedUseSchema,
})

export type CreatureSaveOutcomeOverride = z.infer<typeof creatureSaveOutcomeOverrideSchema>

function circumstanceClause(circumstance: CreatureEffectCircumstance | undefined): string {
  if (!circumstance) return ''
  switch (circumstance.kind) {
    case 'vs-magic':
      return ' against spells and other magical effects'
    case 'vs-condition':
      return ` to avoid or end the ${getEffectConditionLabel(circumstance.conditionId)} condition`
    case 'ally-adjacent-to-target': {
      const feet = circumstance.distanceFeet ?? 5
      return ` against a creature if at least one ally is within ${feet} feet of the creature and the ally doesn't have the Incapacitated condition`
    }
    case 'in-light':
      return ` while ${formatLightExposureInPhrase(circumstance.exposure)}`
    default: {
      const _exhaustive: never = circumstance
      return _exhaustive
    }
  }
}

/** Subject-less grant summary — not rules-facing prose. */
export function formatCreatureRollAdjustmentSentence(adjustment: CreatureRollAdjustment): string {
  const mode = CREATURE_ROLL_ADJUSTMENT_MODE_ENTRIES[adjustment.mode].label
  const rolls = formatCreatureRollTargetList(sortCreatureRollTargetsByVocabulary(adjustment.rolls))
  return `${mode} on ${rolls}${circumstanceClause(adjustment.circumstance)}.`
}

/** Stat-block use notation, such as `3/Day`. */
export function formatCreatureSaveOutcomeOverrideNotation(limitedUse: RestLimitedUse): string {
  return formatLimitedUseNotation(limitedUse, 'stat-block')
}

export { formatCreatureRollTargetList, sortCreatureRollTargetsByVocabulary }
