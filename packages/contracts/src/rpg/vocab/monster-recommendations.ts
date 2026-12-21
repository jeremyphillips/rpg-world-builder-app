import { z } from 'zod'

import { addCustomRefinementIssue } from '../../lib/add-custom-refinement-issue'
import { skillSchema } from '../content/skill-proficiency'
import { alignmentSchema } from './alignment'
import { creatureSizeSchema } from './creature-size'

// ---------------------------------------------------------------------------
// Creature-type monster recommendations — optional campaign/system metadata for
// monster editor suggestions. Languages stay on top-level `languageAffinities`.
// ---------------------------------------------------------------------------

export const MONSTER_RECOMMENDATION_ACTION_DEFINITION_IDS = ['save'] as const

export const MONSTER_RECOMMENDATION_ACTION_FAMILY_IDS = ['breath-weapon'] as const

export const monsterActionFamilyRecommendationSchema = z
  .object({
    definitionId: z.literal(MONSTER_RECOMMENDATION_ACTION_DEFINITION_IDS[0]),
    familyId: z.literal(MONSTER_RECOMMENDATION_ACTION_FAMILY_IDS[0]),
  })
  .strict()

export type MonsterActionFamilyRecommendation = z.infer<
  typeof monsterActionFamilyRecommendationSchema
>

function refineUniqueStringItems(path: (string | number)[]) {
  return (items: readonly string[], ctx: z.RefinementCtx) => {
    if (new Set(items).size !== items.length) {
      addCustomRefinementIssue(ctx, 'Choose each option only once.', path)
    }
  }
}

function refineUniqueActionFamilies(
  ctx: z.RefinementCtx,
  families: readonly MonsterActionFamilyRecommendation[],
) {
  const keys = families.map((entry) => `${entry.definitionId}:${entry.familyId}`)
  if (new Set(keys).size !== keys.length) {
    addCustomRefinementIssue(ctx, 'Choose each option only once.', ['actionFamilies'])
  }
}

const monsterRecommendationsFieldsSchema = z
  .object({
    alignments: z.array(alignmentSchema).superRefine(refineUniqueStringItems(['alignments'])),
    sizeIds: z.array(creatureSizeSchema).superRefine(refineUniqueStringItems(['sizeIds'])),
    senseIds: z
      .array(z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/))
      .superRefine(refineUniqueStringItems(['senseIds'])),
    skillRefs: z.array(skillSchema).superRefine(refineUniqueStringItems(['skillRefs'])),
    actionFamilies: z
      .array(monsterActionFamilyRecommendationSchema)
      .max(1)
      .superRefine((families, ctx) => refineUniqueActionFamilies(ctx, families)),
  })
  .partial()
  .strict()

export const monsterRecommendationsSchema = monsterRecommendationsFieldsSchema.superRefine(
  (value, ctx) => {
    if (Object.keys(value).length === 0) {
      addCustomRefinementIssue(ctx, 'Provide at least one recommendation field.', [])
    }
  },
)

export type MonsterRecommendations = z.infer<typeof monsterRecommendationsSchema>

/** Partial recommendation patch — allows field-level clears; rejects `{}`. */
export const monsterRecommendationsPatchSchema = monsterRecommendationsFieldsSchema.superRefine(
  (value, ctx) => {
    if (Object.keys(value).length === 0) {
      addCustomRefinementIssue(ctx, 'Provide at least one recommendation field.', [])
    }
  },
)

export type MonsterRecommendationsPatch = z.infer<typeof monsterRecommendationsPatchSchema>

export function vocabularyStringSetsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) {
    return false
  }

  const left = [...a].sort()
  const right = [...b].sort()
  return left.every((value, index) => value === right[index])
}

export function monsterActionFamilySetsEqual(
  a: readonly MonsterActionFamilyRecommendation[],
  b: readonly MonsterActionFamilyRecommendation[],
): boolean {
  if (a.length !== b.length) {
    return false
  }

  const serialize = (entry: MonsterActionFamilyRecommendation) =>
    `${entry.definitionId}:${entry.familyId}`
  const left = [...a].map(serialize).sort()
  const right = [...b].map(serialize).sort()
  return left.every((value, index) => value === right[index])
}
