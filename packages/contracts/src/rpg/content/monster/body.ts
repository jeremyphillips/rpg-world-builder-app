import { z } from 'zod'

import { creatureFamilyIdSchema } from '../../vocab/creature-family'
import { abilitySchema } from '../../vocab/ability'
import { challengeRatingSchema } from '../../vocab/challenge-rating'
import { movementAlternativeSchema } from '../../vocab/movement-mode'
import {
  creatureAbilityScoresSchema,
  creatureAlignmentSchema,
  creatureMovementSchema,
  creatureSensesDraftSchema,
  creatureSensesSchema,
  creatureCommunicationSchema,
  EMPTY_CREATURE_COMMUNICATION,
  creatureSizesDraftSchema,
  creatureSizesSchema,
  creatureSkillProficiencyEntrySchema,
  creatureLanguageProficiencyEntrySchema,
  creatureDefensesSchema,
  creatureTypeRefSchema,
  creatureWeaponProficiencyTargetSchema,
  equipmentInstanceSchemaBase,
} from '../creature'
import { MONSTER_CONTENT_TYPE_TERM } from '../../primitives/content/content-type-terms'
import {
  createDraftInputSchema,
  createPublishInputSchema,
  draftStoredSchema,
  publishStoredSchema,
} from '../lib/envelope/content-input-schemas'
import { type ContentMeta, type Slug } from '../lib/envelope'
import { contentStoredOverlayPatchSchema } from '../lib/system-overlay/patch-document'
import { mergeSystemOverlayUpdateEnvelope } from '../lib/system-overlay/system-overlay-update'
import {
  overlayDeleteEntryIdRows,
  overlayRestoreIdRows,
  overlaySlugList,
} from '../lib/system-overlay/overlay-presets'
import {
  mediaBearingAuthoredContentBodySchema,
  mediaBearingDraftAuthoredContentBodySchema,
} from '../lib/media/media-bearing-content'
import {
  monsterActionDraftSchema,
  monsterActionSchema,
  monsterBonusActionDraftSchema,
  monsterBonusActionSchema,
  monsterLegendaryActionsBlockDraftSchema,
  monsterLegendaryActionsBlockSchema,
  monsterReactionDraftSchema,
  monsterReactionSchema,
} from './action'
import { monsterFormsDraftSchema, monsterFormsSchema } from './forms/forms'
import { monsterLairDraftSchema, monsterLairSchema } from './lair/lair-schema'
import { refineEquipmentInstanceInvariants } from '../equipment/instance/instance-invariants'
import type { EquipmentInstance } from '../equipment/instance/instance'
import { normalizeEquipmentInstance } from '../equipment/instance/normalize-equipment-instance'
import { monsterArmorClassSchema, monsterHitPointsSchema } from './stat-block'
import { monsterTraitDraftSchema, monsterTraitSchema } from './traits'
import { refineMonsterBody } from './body-refinements/refine-monster-body'
import { refineMonsterDraftBody } from './body-refinements/refine-monster-draft-body'

const monsterEquipmentEntrySchemaParsed = equipmentInstanceSchemaBase
  .extend({ entryId: z.string().min(1) })
  .superRefine((entry, ctx) => refineEquipmentInstanceInvariants(entry, ctx))

export const monsterEquipmentEntrySchema = z.preprocess((value) => {
  if (!value || typeof value !== 'object') return value
  return normalizeEquipmentInstance(value as EquipmentInstance)
}, monsterEquipmentEntrySchemaParsed)

export const monsterBodyFields = {
  sizes: creatureSizesSchema,
  creatureType: creatureTypeRefSchema,
  creatureFamilyIds: overlaySlugList(creatureFamilyIdSchema)
    .refine((ids) => new Set(ids).size === ids.length, 'Creature families must be unique.')
    .optional(),
  classIds: overlaySlugList(z.string().min(1))
    .refine((ids) => new Set(ids).size === ids.length, 'Class classifications must be unique.')
    .optional(),
  alignment: creatureAlignmentSchema,
  abilityScores: creatureAbilityScoresSchema,
  armorClass: monsterArmorClassSchema.default({}),
  hitPoints: monsterHitPointsSchema,
  movement: creatureMovementSchema,
  movementAlternative: movementAlternativeSchema.optional(),
  hover: z.boolean().optional(),
  senses: creatureSensesSchema,
  communication: creatureCommunicationSchema.default(EMPTY_CREATURE_COMMUNICATION),
  challengeRating: challengeRatingSchema,
  experiencePointsOverride: z.number().int().min(0).optional(),
  lair: monsterLairSchema.optional(),
  proficiencies: z.object({
    savingThrows: overlaySlugList(abilitySchema).default([]),
    skills: overlaySlugList(creatureSkillProficiencyEntrySchema).default([]),
    languages: overlaySlugList(creatureLanguageProficiencyEntrySchema).default([]),
    additionalLanguageCount: z.number().int().min(1).optional(),
    weapons: overlaySlugList(creatureWeaponProficiencyTargetSchema).default([]),
  }),
  defenses: creatureDefensesSchema,
  equipment: overlayDeleteEntryIdRows(monsterEquipmentEntrySchema).default([]),
  traits: overlayRestoreIdRows(monsterTraitSchema).default([]),
  actions: overlayRestoreIdRows(monsterActionSchema).default([]),
  bonusActions: overlayRestoreIdRows(monsterBonusActionSchema).default([]),
  reactions: overlayRestoreIdRows(monsterReactionSchema).default([]),
  legendaryActions: monsterLegendaryActionsBlockSchema.optional(),
  forms: monsterFormsSchema.optional(),
} as const

export const monsterBodySchema = mediaBearingAuthoredContentBodySchema.extend(monsterBodyFields)

export type MonsterBody = z.infer<typeof monsterBodySchema>

const monsterBodyDraftSchemaBase = mediaBearingDraftAuthoredContentBodySchema(
  MONSTER_CONTENT_TYPE_TERM.label,
).extend({
  ...monsterBodyFields,
  sizes: creatureSizesDraftSchema,
  creatureType: creatureTypeRefSchema.optional(),
  alignment: creatureAlignmentSchema.optional(),
  abilityScores: creatureAbilityScoresSchema.partial().optional(),
  hitPoints: monsterHitPointsSchema.optional(),
  movement: creatureMovementSchema.optional(),
  movementAlternative: movementAlternativeSchema.optional(),
  senses: creatureSensesDraftSchema.optional(),
  challengeRating: challengeRatingSchema.optional(),
  lair: monsterLairDraftSchema.optional(),
  actions: overlayRestoreIdRows(monsterActionDraftSchema).default([]),
  bonusActions: overlayRestoreIdRows(monsterBonusActionDraftSchema).default([]),
  reactions: overlayRestoreIdRows(monsterReactionDraftSchema).default([]),
  legendaryActions: monsterLegendaryActionsBlockDraftSchema.optional(),
  traits: overlayRestoreIdRows(monsterTraitDraftSchema).default([]),
  forms: monsterFormsDraftSchema.optional(),
})

export const monsterBodyDraftSchema = monsterBodyDraftSchemaBase

export type MonsterBodyDraft = z.infer<typeof monsterBodyDraftSchema>

/** Stored monster record — explicit meta + body (Zod superRefine omits output typing). */
export type Monster = ContentMeta & MonsterBody

const monsterStoredSchema = publishStoredSchema(monsterBodySchema).superRefine((monster, ctx) =>
  refineMonsterBody(monster as MonsterBody, ctx),
)

export const monsterSchema = monsterStoredSchema as unknown as z.ZodType<Monster>

const monsterDraftStoredSchemaBase = draftStoredSchema(monsterBodyDraftSchema).superRefine(
  (monster, ctx) => refineMonsterDraftBody(monster as MonsterBodyDraft, ctx),
)

export const monsterDraftStoredSchema = monsterDraftStoredSchemaBase

export type MonsterDraft = z.infer<typeof monsterDraftStoredSchema>

const monsterPublishInputSchema = createPublishInputSchema(monsterBodySchema)
const monsterDraftInputSchema = createDraftInputSchema(monsterBodyDraftSchema)

/** Publish create DTO — explicit shape so Zod `extend` / `superRefine` do not widen trait output. */
export type CreateMonsterInput = MonsterBody & { slug: Slug }

export const createMonsterInputSchema = monsterPublishInputSchema.superRefine((input, ctx) =>
  refineMonsterBody(input as MonsterBody, ctx),
)

export type CreateMonsterDraftInput = MonsterBodyDraft & { slug: Slug }

export const createMonsterDraftInputSchema = monsterDraftInputSchema.superRefine((input, ctx) =>
  refineMonsterDraftBody(input as MonsterBodyDraft, ctx),
)

function monsterUpdateCollectionFields<
  T extends typeof monsterBodySchema.shape | typeof monsterBodyDraftSchema.shape,
>(shape: T) {
  // Full-record defaults belong to create/read. A partial update must not clear a sibling field.
  return {
    armorClass: z.undefined().or(shape.armorClass),
    communication: z.undefined().or(shape.communication),
    equipment: z.undefined().or(shape.equipment),
    traits: z.undefined().or(shape.traits),
    actions: z.undefined().or(shape.actions),
    bonusActions: z.undefined().or(shape.bonusActions),
    reactions: z.undefined().or(shape.reactions),
  }
}

export const updateMonsterInputSchema = mergeSystemOverlayUpdateEnvelope(
  monsterPublishInputSchema.partial().extend({
    ...monsterUpdateCollectionFields(monsterBodySchema.shape),
    creatureFamilyIds: monsterBodyFields.creatureFamilyIds.nullable(),
    classIds: monsterBodyFields.classIds.nullable(),
    experiencePointsOverride: z.number().int().min(0).nullable().optional(),
    hover: z.boolean().nullable().optional(),
    description: z.string().nullable().optional(),
    movementAlternative: movementAlternativeSchema.nullable().optional(),
    lair: monsterLairSchema.nullable().optional(),
  }),
)

export type UpdateMonsterInput = z.infer<typeof updateMonsterInputSchema>

export const updateMonsterDraftInputSchema = mergeSystemOverlayUpdateEnvelope(
  monsterDraftInputSchema
    .partial()
    .extend({
      ...monsterUpdateCollectionFields(monsterBodyDraftSchema.shape),
      sizes: z.undefined().or(monsterBodyDraftSchema.shape.sizes),
      creatureFamilyIds: monsterBodyFields.creatureFamilyIds.nullable(),
      classIds: monsterBodyFields.classIds.nullable(),
      movementAlternative: movementAlternativeSchema.nullable().optional(),
      lair: monsterLairDraftSchema.nullable().optional(),
    })
    .superRefine((input, ctx) => refineMonsterDraftBody(input as MonsterBodyDraft, ctx)),
)

export type UpdateMonsterDraftInput = z.infer<typeof updateMonsterDraftInputSchema>

export const monsterPatchSchema = contentStoredOverlayPatchSchema

export type MonsterPatch = z.infer<typeof monsterPatchSchema>
