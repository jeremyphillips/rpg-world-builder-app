import { z } from 'zod'

import { illuminationLevelSchema, type LightExposure } from '../../primitives/light-exposure'
import { formatLightExposureInPhrase } from '../../primitives/light-exposure'
import {
  creatureRollTargetListSchema,
  formatCreatureRollTargetList,
  isUnrestrictedD20TestRollSet,
  refineUniqueCreatureRollTargets,
  sortCreatureRollTargetsByVocabulary,
  type CreatureRollTarget,
} from './roll-target-list'
import type { CreatureRollAdjustment } from './effects'
import { traitHasForVoice, traitSubjectCap, type TraitRulesVoice } from './traits/trait-rules-voice'

const lightSensitivityRollTargetIdSchema = z.enum(['attack', 'ability-check', 'saving-throw'])

export const lightSensitivityConfigSchema = z
  .object({
    exposureKind: z.enum(['sunlight', 'illumination']).default('sunlight'),
    illuminationLevel: illuminationLevelSchema.optional(),
    rollTargets: z
      .array(lightSensitivityRollTargetIdSchema)
      .min(1)
      .default(['attack', 'ability-check']),
  })
  .superRefine((row, ctx) => {
    const rolls = row.rollTargets.map((kind) => ({ kind })) as CreatureRollTarget[]
    refineUniqueCreatureRollTargets(rolls, ctx, ['rollTargets'])
    if (row.exposureKind === 'illumination' && row.illuminationLevel === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'Illumination level is required.',
        path: ['illuminationLevel'],
      })
    }
  })

export type LightSensitivityConfig = z.infer<typeof lightSensitivityConfigSchema>

export function lightSensitivityExposure(config: LightSensitivityConfig): LightExposure {
  if (config.exposureKind === 'sunlight') return { kind: 'sunlight' }
  const level = config.illuminationLevel ?? 'bright'
  return { kind: 'illumination', level }
}

function rollsFromConfig(config: LightSensitivityConfig): CreatureRollTarget[] {
  return sortCreatureRollTargetsByVocabulary(
    config.rollTargets.map((kind) => ({ kind })) as CreatureRollTarget[],
  )
}

export function formatLightSensitivityName(config: LightSensitivityConfig): string {
  const rolls = rollsFromConfig(config)
  const exposure = lightSensitivityExposure(config)
  if (exposure.kind === 'illumination') return 'Light Sensitivity'
  if (isUnrestrictedD20TestRollSet(rolls)) return 'Sunlight Weakness'
  const hasAttack = rolls.some((row) => row.kind === 'attack')
  const hasAbility = rolls.some((row) => row.kind === 'ability-check')
  const hasSave = rolls.some((row) => row.kind === 'saving-throw')
  if (hasAttack && hasAbility && !hasSave) return 'Sunlight Sensitivity'
  return 'Sunlight Sensitivity'
}

export function formatLightSensitivityRules(
  config: LightSensitivityConfig,
  voice: TraitRulesVoice,
): string {
  const exposure = lightSensitivityExposure(config)
  const rolls = formatCreatureRollTargetList(rollsFromConfig(config))
  return `While ${formatLightExposureInPhrase(exposure)}, ${traitSubjectCap(voice)} ${traitHasForVoice(voice)} Disadvantage on ${rolls}.`
}

export function resolveLightSensitivityGrant(
  config: LightSensitivityConfig,
): CreatureRollAdjustment {
  return {
    mode: 'disadvantage',
    rolls: creatureRollTargetListSchema.parse(rollsFromConfig(config)),
    circumstance: { kind: 'in-light', exposure: lightSensitivityExposure(config) },
  }
}
