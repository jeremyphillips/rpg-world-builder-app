import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import type { RefinementCtx } from 'zod'
import { z } from 'zod'

import {
  CREATURE_D20_TEST_TERM,
  CREATURE_ROLL_TARGET_ENTRIES,
} from '../../../vocab/creature-effect'
import { joinNaturalList } from '../../../primitives/prose'
import { getAbilityLabel, abilitySchema } from '../../../vocab/ability'
import { getSkillName, skillSchema } from '../../skill-proficiency'

const creatureAbilityCheckRollTargetSchema = z
  .object({
    kind: z.literal('ability-check'),
    ability: abilitySchema.optional(),
    skillId: skillSchema.optional(),
  })
  .superRefine((target, ctx) => {
    if (target.skillId !== undefined && target.ability === undefined) {
      addCustomRefinementIssue(ctx, 'skillId requires ability.', ['ability'])
    }
  })

export const creatureRollTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('attack') }),
  z.object({ kind: z.literal('saving-throw') }),
  creatureAbilityCheckRollTargetSchema,
])

export type CreatureRollTarget = z.infer<typeof creatureRollTargetSchema>

const VOCABULARY_ROLL_ORDER = [
  'attack',
  'ability-check',
  'saving-throw',
] as const satisfies readonly CreatureRollTarget['kind'][]

function rollTargetFingerprint(target: CreatureRollTarget): string {
  if (target.kind === 'attack') return 'attack'
  if (target.kind === 'saving-throw') return 'saving-throw'
  return `ability-check:${target.ability ?? ''}:${target.skillId ?? ''}`
}

export function sortCreatureRollTargetsByVocabulary(
  rolls: readonly CreatureRollTarget[],
): CreatureRollTarget[] {
  const order = new Map(VOCABULARY_ROLL_ORDER.map((kind, index) => [kind, index]))
  return [...rolls].sort((a, b) => (order.get(a.kind) ?? 0) - (order.get(b.kind) ?? 0))
}

export function refineUniqueCreatureRollTargets(
  rolls: readonly CreatureRollTarget[],
  ctx: RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  const seen = new Set<string>()
  for (let index = 0; index < rolls.length; index += 1) {
    const fingerprint = rollTargetFingerprint(rolls[index]!)
    if (seen.has(fingerprint)) {
      addCustomRefinementIssue(ctx, 'Each roll target can appear only once.', [
        ...pathPrefix,
        index,
      ])
      return
    }
    seen.add(fingerprint)
  }
}

export const creatureRollTargetListSchema = z
  .array(creatureRollTargetSchema)
  .min(1)
  .superRefine((rolls, ctx) => refineUniqueCreatureRollTargets(rolls, ctx))

export function isUnrestrictedD20TestRollSet(rolls: readonly CreatureRollTarget[]): boolean {
  if (rolls.length !== 3) return false
  const kinds = new Set(rolls.map((row) => row.kind))
  if (!kinds.has('attack') || !kinds.has('saving-throw') || !kinds.has('ability-check')) {
    return false
  }
  const abilityCheck = rolls.find((row) => row.kind === 'ability-check')
  if (!abilityCheck || abilityCheck.kind !== 'ability-check') return false
  return abilityCheck.ability === undefined && abilityCheck.skillId === undefined
}

function formatRollTargetLabel(target: CreatureRollTarget): string {
  if (target.kind === 'attack') {
    return CREATURE_ROLL_TARGET_ENTRIES.attack.sentence.plural
  }
  if (target.kind === 'saving-throw') {
    return CREATURE_ROLL_TARGET_ENTRIES['saving-throw'].sentence.plural
  }
  if (target.ability === undefined) {
    return CREATURE_ROLL_TARGET_ENTRIES['ability-check'].sentence.plural
  }
  const ability = getAbilityLabel(target.ability)
  if (target.skillId) return `${ability} (${getSkillName(target.skillId)}) checks`
  return `${ability} checks`
}

/** Joined roll list for rules text (“attack rolls and ability checks”, or “D20 Tests”). */
export function formatCreatureRollTargetList(rolls: readonly CreatureRollTarget[]): string {
  if (isUnrestrictedD20TestRollSet(rolls)) {
    return CREATURE_D20_TEST_TERM.sentence.plural
  }
  const sorted = sortCreatureRollTargetsByVocabulary(rolls)
  return joinNaturalList(sorted.map(formatRollTargetLabel))
}
