import { z } from 'zod'

import { equipmentModifierSchema } from '../../../content/equipment/instance/modifier'
import { builderLevelSchema } from '../../../primitives/level'
import { abilitySchema } from '../../../vocab/ability'
import { optionalAlignmentSchema } from '../../../vocab/alignment'
import { optionalGenderSchema } from '../../../vocab/character-gender'
import { characterNarrativeSchema } from '../../character/sheet/narrative'
import { abilityGenerationMethodSchema } from '../ability/ability-generation'
import { characterBuilderStepIdSchema } from '../../../character-builder/step-ids'
import type { CharacterBuilderDraftScope } from './draft-scope'
import { characterBuilderDraftScopeSchema } from './draft-scope'
import { magicItemGrantSelectionSchema } from '../equipment/inventory/magic-item-selection'
import { characterRelationshipDraftEdgesSchema } from '../../character-relationships/draft'
import { contentMediaSchema } from '../../../primitives/media/content-media'
import { npcTemplateIdSchema } from '../../../vocab/npc/npc-template'
import { classPackageChoiceSchema } from '../equipment/starting/class-package-choice'
import { featPickConfigurationSchema } from './feat-pick-configuration'

// ---------------------------------------------------------------------------
// CharacterBuilderDraft — the temporary workflow object. Allowed to represent
// incomplete choices; step/phase validators (validate.ts, BENCH-080) decide
// what blocks. Persisted to sessionStorage wrapped in
// PersistedCharacterBuilderState; content is referenced by id only — never
// store catalog-derived data, previews, or validation results here.
// ---------------------------------------------------------------------------

export const characterBuilderDraftIdentitySchema = z.object({
  name: z.string().optional(),
  narrative: characterNarrativeSchema.optional(),
  imageKey: z.string().optional(),
  media: contentMediaSchema.optional(),
  alignment: optionalAlignmentSchema,
  gender: optionalGenderSchema,
})

export type CharacterBuilderDraftIdentity = z.infer<typeof characterBuilderDraftIdentitySchema>

export const characterBuilderDraftSpeciesSchema = z.object({
  speciesId: z.string().min(1).optional(),
  heritageId: z.string().min(1).optional(),
})

export type CharacterBuilderDraftSpecies = z.infer<typeof characterBuilderDraftSpeciesSchema>

export const characterBuilderDraftClassSchema = z.object({
  classId: z.string().min(1).optional(),
  subclassId: z.string().min(1).optional(),
  /** Selected class level for single-class builder creation. */
  level: builderLevelSchema,
})

export type CharacterBuilderDraftClass = z.infer<typeof characterBuilderDraftClassSchema>

export const characterBuilderDraftAbilitiesSchema = z.object({
  method: abilityGenerationMethodSchema.optional(),
  /** Base ability assignment before feat increases are applied at evaluation time. */
  scores: z.partialRecord(abilitySchema, z.number().int()).optional(),
})

export type CharacterBuilderDraftAbilities = z.infer<typeof characterBuilderDraftAbilitiesSchema>

export const characterBuilderDraftEquipmentModeSchema = z.enum(['package', 'gold'])

export type CharacterBuilderDraftEquipmentMode = z.infer<
  typeof characterBuilderDraftEquipmentModeSchema
>

export const characterBuilderDraftEquipmentPurchaseSourceModeSchema = z.enum([
  'startingGold',
  'manual',
])

export type CharacterBuilderDraftEquipmentPurchaseSourceMode = z.infer<
  typeof characterBuilderDraftEquipmentPurchaseSourceModeSchema
>

export const characterBuilderDraftEquipmentPurchaseOriginSchema = z.enum([
  'picker',
  'packageConversion',
])

export type CharacterBuilderDraftEquipmentPurchaseOrigin = z.infer<
  typeof characterBuilderDraftEquipmentPurchaseOriginSchema
>

const characterBuilderDraftEquipmentPurchaseBaseSchema = z.object({
  /** Stable row identity for targeting and React keys; assigned on create or hydration. */
  id: z.string().min(1).optional(),
  equipmentId: z.string().min(1),
  quantity: z.number().int().min(1),
  equipped: z.boolean().optional(),
  /** Deep-copied equipment configuration; uses canonical content modifier shape. */
  modifiers: z.array(equipmentModifierSchema).optional(),
  /** Unit price in copper stamped at purchase time — not recomputed from catalog. */
  unitCostCp: z.number().int().min(0).optional(),
})

const startingGoldEquipmentPurchaseSchema = characterBuilderDraftEquipmentPurchaseBaseSchema.extend(
  {
    /** Stamped when the purchase is added; never reinterpreted from mode or catalog. */
    sourceMode: z.literal('startingGold'),
    /** Provenance: user picker intent vs. a converted class package. Required. */
    origin: characterBuilderDraftEquipmentPurchaseOriginSchema,
  },
)

const manualEquipmentPurchaseSchema = characterBuilderDraftEquipmentPurchaseBaseSchema.extend({
  sourceMode: z.literal('manual'),
})

export const characterBuilderDraftEquipmentPurchaseSchema = z.discriminatedUnion('sourceMode', [
  startingGoldEquipmentPurchaseSchema,
  manualEquipmentPurchaseSchema,
])

export type StartingGoldEquipmentPurchase = z.infer<typeof startingGoldEquipmentPurchaseSchema>

export type ManualEquipmentPurchase = z.infer<typeof manualEquipmentPurchaseSchema>

/** Parsed persisted purchase row — `id` optional until hydration normalization. */
export type PersistedCharacterBuilderDraftEquipmentPurchase = z.infer<
  typeof characterBuilderDraftEquipmentPurchaseSchema
>

/** Runtime purchase row after identity normalization — required by mutation and VM APIs. */
export type NormalizedCharacterBuilderDraftEquipmentPurchase =
  PersistedCharacterBuilderDraftEquipmentPurchase & { id: string }

export type CharacterBuilderDraftEquipmentPurchase = PersistedCharacterBuilderDraftEquipmentPurchase

export const EQUIPMENT_GRANT_CONTRIBUTIONS = ['ensure', 'additional'] as const

export type EquipmentGrantContribution = (typeof EQUIPMENT_GRANT_CONTRIBUTIONS)[number]

export const characterBuilderDraftEquipmentGrantSchema = z.object({
  equipmentId: z.string().min(1),
  /**
   * `ensure` (default) raises assembled inventory to this quantity.
   * `additional` adds this quantity on top of package and other channels.
   */
  quantity: z.number().int().min(1),
  contribution: z.enum(EQUIPMENT_GRANT_CONTRIBUTIONS).optional(),
})

export type CharacterBuilderDraftEquipmentGrant = z.infer<
  typeof characterBuilderDraftEquipmentGrantSchema
>

export const characterBuilderDraftEquipmentSchema = z.object({
  mode: characterBuilderDraftEquipmentModeSchema,
  purchases: z.array(characterBuilderDraftEquipmentPurchaseSchema).default([]),
  /**
   * Ensure-at-least inventory materialization for selected starting equipment.
   * Presence here is not an immutable grant and must not be shown as Granted Equipment.
   */
  grants: z.array(characterBuilderDraftEquipmentGrantSchema).optional(),
  /** Magic-item grant selections keyed by allowanceId + equipmentId (upserted). */
  magicItemSelections: z.array(magicItemGrantSelectionSchema).optional(),
  /**
   * Class starting-package decision. Absent means unresolved.
   * Selected, declined, and unavailable are explicit.
   */
  classPackage: classPackageChoiceSchema.optional(),
  /** Builder inventory was edited after the current package selection. */
  editedSincePackageSelection: z.boolean().default(false),
  /** Builder only: skip starting equipment as a whole. Assembly short-circuits. */
  skipped: z.boolean().optional(),
})

export type CharacterBuilderDraftEquipment = z.infer<typeof characterBuilderDraftEquipmentSchema>

export const characterBuilderDraftSchema = z.object({
  identity: characterBuilderDraftIdentitySchema,
  species: characterBuilderDraftSpeciesSchema,
  class: characterBuilderDraftClassSchema,
  abilities: characterBuilderDraftAbilitiesSchema,
  relationshipEdges: characterRelationshipDraftEdgesSchema,
  /**
   * All pending-choice picks (proficiencies, equipment, spells, traits),
   * keyed by deterministic ChoiceSet id (choice-set.ts, BENCH-078).
   */
  choiceSelections: z.record(z.string(), z.array(z.string().min(1))),
  /**
   * Local feat pick configuration keyed by grant occurrence pick key
   * (see grant occurrence serialization).
   */
  featConfigurations: z.record(z.string(), featPickConfigurationSchema).optional(),
  /**
   * Selected NPC role. Absent means no template was chosen.
   * The Commoner resolver fallback never writes this field.
   */
  npcTemplateId: npcTemplateIdSchema.optional(),
  /** Equipment decisions only — inventory and wealth are derived at finalize. */
  equipment: characterBuilderDraftEquipmentSchema.optional(),
  currentStepId: characterBuilderStepIdSchema.optional(),
  touchedStepIds: z.array(characterBuilderStepIdSchema),
})

export type CharacterBuilderDraft = z.infer<typeof characterBuilderDraftSchema>

export function createEmptyCharacterBuilderDraft(): CharacterBuilderDraft {
  return {
    identity: {},
    species: {},
    class: { level: 1 },
    abilities: {},
    relationshipEdges: [],
    choiceSelections: {},
    touchedStepIds: [],
  }
}

// ---------------------------------------------------------------------------
// Persistence wrapper — bump the version on any breaking draft shape change;
// rehydration drops mismatched or unparseable state instead of migrating.
// ---------------------------------------------------------------------------

export const CHARACTER_BUILDER_DRAFT_VERSION = 10

export const persistedCharacterBuilderStateSchema = z.object({
  version: z.literal(CHARACTER_BUILDER_DRAFT_VERSION),
  scope: characterBuilderDraftScopeSchema,
  updatedAt: z.iso.datetime(),
  draft: characterBuilderDraftSchema,
})

export type PersistedCharacterBuilderState = z.infer<typeof persistedCharacterBuilderStateSchema>

export function createPersistedCharacterBuilderState(
  draft: CharacterBuilderDraft,
  scope: CharacterBuilderDraftScope,
): PersistedCharacterBuilderState {
  return {
    version: CHARACTER_BUILDER_DRAFT_VERSION,
    scope,
    updatedAt: new Date().toISOString(),
    draft,
  }
}
