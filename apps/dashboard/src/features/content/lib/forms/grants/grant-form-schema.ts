import { z } from 'zod'
import {
  MAX_CHARACTER_LEVEL,
  PROFICIENCY_POOL_SOURCES,
  abilitySchema,
  addCustomRefinementIssue,
  armorCategorySchema,
  campaignLevelSchema,
  damageTypeIdSchema,
  effectConditionSchema,
  equipmentKindSchema,
  featCategorySchema,
  featChoiceGrantSchema,
  fieldValidationMessages,
  gearKindSchema,
  languageIdSchema,
  movementModeSchema,
  movementOperationSchema,
  senseIdSchema,
  skillSchema,
  spellcastingGearKindSchema,
  toolCategorySchema,
  restKindSchema,
  weaponCategorySchema,
} from '@rpg/contracts'

import { draftOptionalSelect } from '../validation/draft-form-schema-helpers'
import {
  GRANT_MOVEMENT_MATCH_MODE_LABEL,
  GRANT_MOVEMENT_SPEED_LABEL,
  grantFieldMinSelectionsMessage,
  grantFieldRequiredSelectMessage,
  type GrantFieldTermKey,
} from './grant-field-terms'
import { GRANT_DEFAULT_UNLOCK_LEVEL, GRANT_ROW_TYPES } from './grant-form-schema.constants'

export {
  GRANT_DEFAULT_UNLOCK_LABEL,
  GRANT_DEFAULT_UNLOCK_LEVEL,
  GRANT_ROW_TYPE_LABELS,
  GRANT_ROW_TYPES,
  GRANT_TYPE_LABELS,
  GRANT_TYPES,
  MANAGED_SPELLCASTING_GRANT_TYPE,
  formatGrantUnlockLevelLabel,
  type GrantRowType,
  type GrantType,
} from './grant-form-schema.constants'

import {
  EQUIPMENT_GRANT_ITEM_KINDS,
  EQUIPMENT_POOL_CATEGORY_ANY,
  equipmentGrantItemFormSchema,
} from './equipment/equipment-grant-form-fields'
import {
  armorTrainingItemFormSchema,
  PROFICIENCY_POOL_CATEGORY_ANY,
  skillProficiencyItemFormSchema,
  toolProficiencyItemFormSchema,
  weaponProficiencyItemFormSchema,
} from './proficiency/proficiency-grant-form-fields'

const equipmentGrantRowFieldsSchema = z.object({
  itemKind: z.enum(EQUIPMENT_GRANT_ITEM_KINDS).optional(),
  equipmentSlug: z.string().min(1).optional(),
  quantity: z.coerce.number().int().min(1).optional(),
  equipped: z.boolean().optional(),
  choose: z.coerce.number().int().min(1).optional(),
  poolSource: z.enum(PROFICIENCY_POOL_SOURCES).optional(),
  poolEquipmentSlugs: z.array(z.string().min(1)).optional(),
  poolEquipmentKind: equipmentKindSchema.optional(),
  poolToolCategory: z
    .union([toolCategorySchema, z.literal(EQUIPMENT_POOL_CATEGORY_ANY)])
    .optional(),
  poolWeaponCategory: z
    .union([weaponCategorySchema, z.literal(EQUIPMENT_POOL_CATEGORY_ANY)])
    .optional(),
  poolArmorCategory: z
    .union([armorCategorySchema, z.literal(EQUIPMENT_POOL_CATEGORY_ANY)])
    .optional(),
  poolGearKind: z.union([gearKindSchema, z.literal(EQUIPMENT_POOL_CATEGORY_ANY)]).optional(),
  poolSpellcastingGearKind: z
    .union([spellcastingGearKindSchema, z.literal(EQUIPMENT_POOL_CATEGORY_ANY)])
    .optional(),
})

const proficiencyGrantRowFieldsSchema = z.object({
  proficiencySource: z.enum(['specific', 'category', 'pool']).optional(),
  weaponProficiencySlugs: z.array(z.string().min(1)).optional(),
  weaponProficiencyCategories: z.array(weaponCategorySchema).optional(),
  weaponProficiencyPoolSlugs: z.array(z.string().min(1)).optional(),
  weaponProficiencyPoolCategory: z
    .union([weaponCategorySchema, z.literal(PROFICIENCY_POOL_CATEGORY_ANY)])
    .optional(),
  toolProficiencySlugs: z.array(z.string().min(1)).optional(),
  toolProficiencyCategories: z.array(toolCategorySchema).optional(),
  toolProficiencyPoolSlugs: z.array(z.string().min(1)).optional(),
  toolProficiencyPoolCategories: z.array(toolCategorySchema).optional(),
  toolProficiencyPoolFilteredToolSlugs: z.array(z.string().min(1)).optional(),
  skillProficiencyIds: z.array(skillSchema).optional(),
  skillProficiencyPoolIds: z.array(skillSchema).optional(),
  armorTrainingSlugs: z.array(z.string().min(1)).optional(),
  armorTrainingCategories: z.array(armorCategorySchema).optional(),
  armorTrainingPoolSlugs: z.array(z.string().min(1)).optional(),
  armorTrainingPoolCategory: z
    .union([armorCategorySchema, z.literal(PROFICIENCY_POOL_CATEGORY_ANY)])
    .optional(),
})

function applyFormSchemaIssues(
  ctx: z.RefinementCtx,
  result: { success: boolean; error?: z.ZodError },
): void {
  if (result.success || !result.error) return

  for (const issue of result.error.issues) {
    addCustomRefinementIssue(ctx, issue.message, issue.path)
  }
}

function shouldSkipProficiencySchemaForEmptySpecific(
  row: { proficiencySource?: string },
  specificSlugs: string[] | undefined,
): boolean {
  return row.proficiencySource === 'specific' && !specificSlugs?.length
}

function validateSpellGrantUsesLimit(
  row: {
    spellUseCountKind?: string
    spellUseCount?: number | string
    spellMinimumRest?: string
  },
  ctx: z.RefinementCtx,
): void {
  if (row.spellUseCountKind !== 'fixed' && row.spellUseCountKind !== 'proficiency-bonus') {
    addCustomRefinementIssue(ctx, 'Choose how many uses this spell grant has.', [
      'spellUseCountKind',
    ])
  }
  if (row.spellUseCountKind === 'fixed') {
    const value =
      typeof row.spellUseCount === 'number' ? row.spellUseCount : Number(row.spellUseCount)
    if (!Number.isInteger(value) || value < 1) {
      addCustomRefinementIssue(ctx, 'Enter at least one use.', ['spellUseCount'])
    }
  }
  if (!row.spellMinimumRest) {
    addCustomRefinementIssue(ctx, 'Choose the rest that restores these uses.', ['spellMinimumRest'])
  }
}

function validateSpellsGrantRow(
  row: {
    spellAvailability?: boolean
    spellCastingEnabled?: boolean
    spellUseLimit?: string
    spellUseCountKind?: string
    spellUseCount?: number | string
    spellMinimumRest?: string
    spellAllowsSlotCasting?: boolean
    spellIds?: string[]
  },
  ctx: z.RefinementCtx,
): void {
  const hasAvailability = row.spellAvailability === true
  const hasCasting = row.spellCastingEnabled === true

  if (!hasAvailability && !hasCasting) {
    addCustomRefinementIssue(ctx, 'Enable availability, casting, or both for this spell grant.', [
      'spellAvailability',
    ])
  }

  if (hasCasting && row.spellUseLimit === 'uses') {
    validateSpellGrantUsesLimit(row, ctx)
  }

  if (row.spellAllowsSlotCasting === true && !hasAvailability) {
    addCustomRefinementIssue(ctx, 'Slot casting requires always-prepared availability.', [
      'spellAllowsSlotCasting',
    ])
  }

  if (!row.spellIds?.length) {
    addCustomRefinementIssue(ctx, grantFieldMinSelectionsMessage('spellIds'), ['spellIds'])
  }
}

const SPECIFIC_PROFICIENCY_REQUIRED_SELECTIONS: ReadonlyArray<{
  grantType: string
  path: GrantFieldTermKey
  hasSelection: (row: z.infer<ReturnType<typeof createGrantRowFormSchemaBase>>) => boolean
}> = [
  {
    grantType: 'skillProficiency',
    path: 'skillProficiencyIds',
    hasSelection: (row) => Boolean(row.skillProficiencyIds?.length),
  },
  {
    grantType: 'toolProficiency',
    path: 'toolProficiencySlugs',
    hasSelection: (row) => Boolean(row.toolProficiencySlugs?.length),
  },
  {
    grantType: 'weaponProficiency',
    path: 'weaponProficiencySlugs',
    hasSelection: (row) => Boolean(row.weaponProficiencySlugs?.length),
  },
  {
    grantType: 'armorTraining',
    path: 'armorTrainingSlugs',
    hasSelection: (row) => Boolean(row.armorTrainingSlugs?.length),
  },
]

function validateProficiencySpecificGrantRow(
  row: z.infer<ReturnType<typeof createGrantRowFormSchemaBase>>,
  ctx: z.RefinementCtx,
): void {
  if (row.proficiencySource !== 'specific') return

  for (const selection of SPECIFIC_PROFICIENCY_REQUIRED_SELECTIONS) {
    if (row.grantType !== selection.grantType || selection.hasSelection(row)) continue
    addCustomRefinementIssue(ctx, grantFieldMinSelectionsMessage(selection.path), [selection.path])
  }
}

function validateMovementGrantRow(
  row: z.infer<ReturnType<typeof createGrantRowFormSchemaBase>>,
  ctx: z.RefinementCtx,
): void {
  if (!row.movementMode) {
    addCustomRefinementIssue(ctx, grantFieldRequiredSelectMessage('movementMode'), ['movementMode'])
  }

  if (!row.movementOperation) {
    addCustomRefinementIssue(ctx, grantFieldRequiredSelectMessage('movementOperation'), [
      'movementOperation',
    ])
  }

  if (row.movementOperation === 'match') {
    if (!row.movementMatchMode || row.movementMatchMode === row.movementMode) {
      addCustomRefinementIssue(
        ctx,
        fieldValidationMessages.requiredSelect({ label: GRANT_MOVEMENT_MATCH_MODE_LABEL }),
        ['movementMatchMode'],
      )
    }
    return
  }

  if (row.movementFeet === undefined || String(row.movementFeet) === '') {
    addCustomRefinementIssue(
      ctx,
      fieldValidationMessages.requiredSelect({ label: GRANT_MOVEMENT_SPEED_LABEL }),
      ['movementFeet'],
    )
  }
}

function addValidationIssue(ctx: z.RefinementCtx, message: string, path: string): void {
  addCustomRefinementIssue(ctx, message, [path])
}

type GrantRowValues = z.infer<ReturnType<typeof createGrantRowFormSchemaBase>>

const ATOMIC_GRANT_REQUIRED_SELECTIONS: ReadonlyArray<{
  grantType: string
  path: string
  termKey: GrantFieldTermKey
  multiple: boolean
  isMissing: (row: GrantRowValues) => boolean
}> = [
  {
    grantType: 'senses',
    path: 'senseType',
    termKey: 'senseType',
    multiple: false,
    isMissing: (row) => !row.senseType,
  },
  {
    grantType: 'resistances',
    path: 'resistances',
    termKey: 'resistances',
    multiple: true,
    isMissing: (row) => !row.resistances?.length,
  },
  {
    grantType: 'damageType',
    path: 'damageType',
    termKey: 'damageType',
    multiple: true,
    isMissing: (row) => !row.damageType?.length,
  },
  {
    grantType: 'languages',
    path: 'language',
    termKey: 'language',
    multiple: false,
    isMissing: (row) => !row.language,
  },
  {
    grantType: 'featChoice',
    path: 'featCategory',
    termKey: 'featCategory',
    multiple: false,
    isMissing: (row) => !row.featCategory,
  },
]

function grantSelectionValidationMessage(termKey: GrantFieldTermKey, multiple: boolean): string {
  return multiple
    ? grantFieldMinSelectionsMessage(termKey)
    : grantFieldRequiredSelectMessage(termKey)
}

function validateAtomicGrantRow(row: GrantRowValues, ctx: z.RefinementCtx): void {
  for (const selection of ATOMIC_GRANT_REQUIRED_SELECTIONS) {
    if (row.grantType !== selection.grantType || !selection.isMissing(row)) continue
    addValidationIssue(
      ctx,
      grantSelectionValidationMessage(selection.termKey, selection.multiple),
      selection.path,
    )
  }

  if (row.grantType === 'movement') {
    validateMovementGrantRow(row, ctx)
  }
}

type GrantRowValuesForValidation = z.infer<ReturnType<typeof createGrantRowFormSchemaBase>>

function validateProficiencyGrantRow(
  row: GrantRowValuesForValidation,
  ctx: z.RefinementCtx,
  specificSlugs: string[] | undefined,
  itemSchema: z.ZodType,
): void {
  validateProficiencySpecificGrantRow(row, ctx)
  if (shouldSkipProficiencySchemaForEmptySpecific(row, specificSlugs)) return
  applyFormSchemaIssues(ctx, itemSchema.safeParse(row))
}

function validateRollAdjustmentGrantRow(
  row: GrantRowValuesForValidation,
  ctx: z.RefinementCtx,
): void {
  if (!row.rollMode) addValidationIssue(ctx, 'Choose advantage or disadvantage.', 'rollMode')
  if (!row.rollTargets?.length) addValidationIssue(ctx, 'Choose at least one roll.', 'rollTargets')
  if (row.rollTargets?.includes('ability-check') && !row.rollCheckAbility) {
    addValidationIssue(ctx, 'Choose the ability for this check.', 'rollCheckAbility')
  }
  if (row.circumstanceKind === 'vs-condition' && !row.circumstanceConditionId) {
    addValidationIssue(ctx, 'Choose the condition.', 'circumstanceConditionId')
  }
}

function validateSaveOutcomeGrantRow(row: GrantRowValuesForValidation, ctx: z.RefinementCtx): void {
  const uses =
    typeof row.saveOutcomeUses === 'number' ? row.saveOutcomeUses : Number(row.saveOutcomeUses)
  if (!Number.isInteger(uses) || uses < 1) {
    addValidationIssue(ctx, 'Enter at least one use.', 'saveOutcomeUses')
  }
  if (!row.saveOutcomeRest) {
    addValidationIssue(ctx, 'Choose the rest that restores these uses.', 'saveOutcomeRest')
  }
}

const GRANT_ROW_VALIDATORS: Partial<
  Record<string, (row: GrantRowValuesForValidation, ctx: z.RefinementCtx) => void>
> = {
  equipment: (row, ctx) => applyFormSchemaIssues(ctx, equipmentGrantItemFormSchema.safeParse(row)),
  weaponProficiency: (row, ctx) =>
    validateProficiencyGrantRow(
      row,
      ctx,
      row.weaponProficiencySlugs,
      weaponProficiencyItemFormSchema,
    ),
  toolProficiency: (row, ctx) =>
    validateProficiencyGrantRow(row, ctx, row.toolProficiencySlugs, toolProficiencyItemFormSchema),
  skillProficiency: (row, ctx) =>
    validateProficiencyGrantRow(row, ctx, row.skillProficiencyIds, skillProficiencyItemFormSchema),
  armorTraining: (row, ctx) =>
    validateProficiencyGrantRow(row, ctx, row.armorTrainingSlugs, armorTrainingItemFormSchema),
  spells: validateSpellsGrantRow,
  rollAdjustment: validateRollAdjustmentGrantRow,
  saveOutcomeOverride: validateSaveOutcomeGrantRow,
}

function validateGrantRow(row: GrantRowValuesForValidation, ctx: z.RefinementCtx): void {
  validateAtomicGrantRow(row, ctx)
  GRANT_ROW_VALIDATORS[row.grantType]?.(row, ctx)
}

function createGrantRowFormSchemaBase(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .object({
      /** Stable grant row id. New rows receive an opaque id when they are added. */
      id: z.string().min(1).optional(),
      grantType: z.enum(GRANT_ROW_TYPES),
      /**
       * Unlock level for this grant row. `undefined` or `default` = the parent unlock
       * (feature level for class/subclass features; level 1 for species traits).
       * Class/subclass feature grants may also pick a later character level (> feature.level).
       * Species trait grants pick any character level independently.
       */
      unlockLevel: z
        .union([
          z.literal(GRANT_DEFAULT_UNLOCK_LEVEL),
          z.coerce.number().pipe(campaignLevelSchema(maxLevel)),
        ])
        .optional(),
      resistances: z.array(damageTypeIdSchema).optional(),
      damageType: z.array(damageTypeIdSchema).optional(),
      senseType: draftOptionalSelect(senseIdSchema),
      senseRange: z.coerce.number().int().min(0).optional(),
      movementMode: draftOptionalSelect(movementModeSchema),
      movementOperation: draftOptionalSelect(movementOperationSchema),
      movementFeet: z.coerce.number().optional(),
      movementMatchMode: draftOptionalSelect(movementModeSchema),
      language: draftOptionalSelect(languageIdSchema),
      /** Spellcasting ability for a `spells` row. */
      spellAbility: abilitySchema.optional(),
      /** When true, grants `availability: always_prepared`. */
      spellAvailability: z.boolean().optional(),
      /** When true, grants a nested `casting` free-cast entitlement. */
      spellCastingEnabled: z.boolean().optional(),
      /** `at-will` omits a limit. `uses` requires a count and a rest threshold. */
      spellUseLimit: z.enum(['at-will', 'uses']).optional(),
      spellUseCountKind: z.enum(['fixed', 'proficiency-bonus']).optional(),
      spellUseCount: z.coerce.number().int().min(1).optional(),
      spellMinimumRest: restKindSchema.optional(),
      /** Optional slot-casting permission on the free-cast entitlement (requires availability in v1). */
      spellAllowsSlotCasting: z.boolean().optional(),
      /** Spell slugs granted by this row. */
      spellIds: z.array(z.string()).optional(),
      featCategory: draftOptionalSelect(featCategorySchema),
      featChoose: z.coerce.number().int().min(1).optional(),
      featAllowAnyQualifying: z.boolean().optional(),
      featReplaceable: z.boolean().optional(),
      featRecommendedIds: z.array(z.string()).optional(),
      rollMode: z.enum(['advantage', 'disadvantage']).optional(),
      rollTargets: z.array(z.enum(['attack', 'saving-throw', 'ability-check'])).optional(),
      rollCheckAbility: abilitySchema.optional(),
      rollSkillId: z.string().min(1).optional(),
      circumstanceKind: z
        .enum(['vs-magic', 'vs-condition', 'ally-adjacent-to-target', 'in-light'])
        .optional(),
      circumstanceConditionId: effectConditionSchema.optional(),
      saveOutcomeUses: z.coerce.number().int().min(1).optional(),
      saveOutcomeRest: restKindSchema.optional(),
    })
    .merge(equipmentGrantRowFieldsSchema)
    .merge(proficiencyGrantRowFieldsSchema)
}

export function createGrantRowFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return createGrantRowFormSchemaBase(maxLevel).superRefine(validateGrantRow)
}

const grantRowFormSchemaBase = createGrantRowFormSchemaBase()
export const grantRowFormSchema = grantRowFormSchemaBase.superRefine(validateGrantRow)

export type GrantRowForm = z.infer<typeof grantRowFormSchema>

/** Reads the shared category and count from an incomplete grant row. */
export function readFeatChoiceFromDraft(category: unknown, choose: unknown) {
  const count = typeof choose === 'string' && choose.trim() !== '' ? Number(choose) : choose
  const parsed = featChoiceGrantSchema.safeParse({
    category,
    choose: count === '' ? undefined : count,
  })
  return parsed.success ? parsed.data : undefined
}
