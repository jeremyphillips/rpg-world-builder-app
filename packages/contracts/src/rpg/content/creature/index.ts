import { z } from 'zod'
import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'

import { overlaySlugList } from '../lib/system-overlay/overlay-presets'

import { abilityScoreSchema } from '../../vocab/ability'
import { alignmentSchema } from '../../vocab/alignment'
import { damageTypeIdSchema, getDamageTypeLabel } from '../../vocab/damage'
import { effectConditionSchema } from '../../vocab/effect-condition'
import {
  creatureSizeSchema,
  creatureSizesDraftSchema,
  creatureSizesSchema,
} from '../../vocab/creature-size'
import { creatureTypeSchema } from '../../vocab/creature-type'
import {
  isStandardSenseRange,
  senseDraftSchema,
  senseSchema,
  standardSenseRangeValidationMessage,
} from '../../vocab/sense'
import { movementSpeedsSchema } from '../../vocab/movement-mode'
import { skillSchema } from '../skill-proficiency'
import { proficiencyRankSchema } from '../../vocab/proficiency'
import { weaponProficiencyGrantSetSchema } from '../../primitives/proficiency/typed-proficiency-grant-set'
import { weaponCategorySchema } from '../../vocab/weapon/category'
import {
  CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES,
  CREATURE_DAMAGE_DEFENSE_LIST_NOUNS,
  CREATURE_DAMAGE_DEFENSE_LISTS,
  type CreatureDamageDefenseList,
} from '../../vocab/creature/damage-defense-list'
import {
  equipmentInstanceSchema,
  equipmentInstanceSchemaBase,
} from '../equipment/instance/instance'

/**
 * Shared creature value objects for contracts that describe creatures.
 *
 * Future monster schemas should compose these pieces into a catalog content
 * record: `contentMetaSchema.extend(monsterBodySchema.shape)`, with stat-block
 * fields such as size, creatureType, movement, senses, challenge rating, actions,
 * and explicit skill/save modifiers. Do not model monsters by extending
 * `characterSchema`; characters are owned sheets (see `rpg/runtime/`), monsters are content records.
 */

// ---------------------------------------------------------------------------
// Creature identity and physical profile references
// ---------------------------------------------------------------------------

export const creatureAlignmentSchema = alignmentSchema
export const creatureSizeRefSchema = creatureSizeSchema
export { creatureSizesSchema, creatureSizesDraftSchema }
export const creatureTypeRefSchema = creatureTypeSchema
export const creatureMovementSchema = movementSpeedsSchema
export const creatureSensesSchema = overlaySlugList(senseSchema).default([])

export const creatureSensesDraftSchema = overlaySlugList(senseDraftSchema).default([])

export {
  TELEPATHY_MILE_FEET,
  creatureCommunicationSchema,
  refineCreatureTelepathyRange,
  EMPTY_CREATURE_COMMUNICATION,
  type CreatureCommunication,
} from './profile/communication'
export {
  creatureLanguageProficiencyEntrySchema,
  type CreatureLanguageProficiencyEntry,
} from './proficiencies/proficiencies'
export { formatTelepathyRange } from './profile/communication'

/** Publish validation — every sense row needs a range in feet. */
export function refineCreatureSenseRanges(
  senses: readonly { type: string; range?: number }[],
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  senses.forEach((sense, index) => {
    if (sense.range === undefined) {
      addCustomRefinementIssue(ctx, 'Enter a range in feet for each sense.', [
        ...path,
        index,
        'range',
      ])
      return
    }
    if (!isStandardSenseRange(sense.range)) {
      addCustomRefinementIssue(ctx, standardSenseRangeValidationMessage(), [
        ...path,
        index,
        'range',
      ])
    }
  })
}

// ---------------------------------------------------------------------------
// Ability scores
// ---------------------------------------------------------------------------

export const creatureAbilityScoresSchema = z.object({
  str: abilityScoreSchema,
  dex: abilityScoreSchema,
  con: abilityScoreSchema,
  int: abilityScoreSchema,
  wis: abilityScoreSchema,
  cha: abilityScoreSchema,
})

export type CreatureAbilityScores = z.infer<typeof creatureAbilityScoresSchema>

// ---------------------------------------------------------------------------
// Hit points
// ---------------------------------------------------------------------------

/**
 * Monster stat-block hit points.
 *
 * `average` stores the rendered average value. `formula` can hold SRD-style
 * dice text such as "6d8 + 18" without forcing a full roll-expression grammar
 * before monsters are modeled.
 */
export const creatureStatBlockHitPointsSchema = z.object({
  average: z.number().int().min(0),
  formula: z.string().min(1).optional(),
})

export type CreatureStatBlockHitPoints = z.infer<typeof creatureStatBlockHitPointsSchema>

// ---------------------------------------------------------------------------
// Proficiency entries (neutral — characters extend with sources / mastery)
// ---------------------------------------------------------------------------

export const creatureSkillProficiencyEntrySchema = z.object({
  skill: skillSchema,
  rank: proficiencyRankSchema,
})

export type CreatureSkillProficiencyEntry = z.infer<typeof creatureSkillProficiencyEntrySchema>

export const creatureWeaponProficiencyTargetSchema = z
  .object({
    weaponId: z.string().min(1).optional(),
    weaponCategory: weaponCategorySchema.optional(),
  })
  .superRefine((target, ctx) => {
    const hasWeaponId = target.weaponId !== undefined
    const hasCategory = target.weaponCategory !== undefined
    if (hasWeaponId === hasCategory) {
      addCustomRefinementIssue(
        ctx,
        'Provide exactly one of weaponId or weaponCategory.',
        hasWeaponId ? ['weaponCategory'] : ['weaponId'],
      )
    }
  })

export type CreatureWeaponProficiencyTarget = z.infer<typeof creatureWeaponProficiencyTargetSchema>

/** Monster and class weapon proficiency buckets at rest (`categories` + `items`). */
export const creatureWeaponProficienciesSchema = weaponProficiencyGrantSetSchema

export type CreatureWeaponProficiencies = z.infer<typeof creatureWeaponProficienciesSchema>

export const EMPTY_CREATURE_WEAPON_PROFICIENCIES: CreatureWeaponProficiencies = {
  categories: [],
  items: [],
}

export const creatureDefensesSchema = z.object({
  vulnerabilities: overlaySlugList(damageTypeIdSchema).default([]),
  resistances: overlaySlugList(damageTypeIdSchema).default([]),
  immunities: overlaySlugList(damageTypeIdSchema).default([]),
  conditionImmunities: overlaySlugList(effectConditionSchema).default([]),
})

export type CreatureDefenses = z.infer<typeof creatureDefensesSchema>

/** Per-option disabled state for damage-defense comboboxes (cross-list exclusion). */
export function resolveDamageDefenseOptionState(
  damageTypeId: string,
  activeList: CreatureDamageDefenseList,
  defenses: {
    vulnerabilities?: readonly string[]
    resistances?: readonly string[]
    immunities?: readonly string[]
  },
): { disabled: boolean; disabledReason?: string } {
  for (const list of CREATURE_DAMAGE_DEFENSE_LISTS) {
    if (list === activeList) continue
    if ((defenses[list] ?? []).includes(damageTypeId)) {
      return {
        disabled: true,
        disabledReason: `Already in ${CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES[list].label}`,
      }
    }
  }
  return { disabled: false }
}

/** Publish guard: a damage type belongs to at most one damage-defense list. */
export function refineCreatureDamageDefenses(
  defenses: {
    vulnerabilities?: readonly string[]
    resistances?: readonly string[]
    immunities?: readonly string[]
  },
  ctx: z.RefinementCtx,
  prefix: (string | number)[] = [],
): void {
  const seen = new Map<string, CreatureDamageDefenseList>()
  for (const list of CREATURE_DAMAGE_DEFENSE_LISTS) {
    for (const [index, damageType] of (defenses[list] ?? []).entries()) {
      const prior = seen.get(damageType)
      if (prior) {
        addCustomRefinementIssue(
          ctx,
          `${getDamageTypeLabel(damageType)} is already a ${CREATURE_DAMAGE_DEFENSE_LIST_NOUNS[prior]}.`,
          [...prefix, list, index],
        )
      } else {
        seen.set(damageType, list)
      }
    }
  }
}

export { equipmentInstanceSchema, equipmentInstanceSchemaBase }
export type { EquipmentInstance } from '../equipment/instance/instance'
