import { z } from 'zod'
import {
  addCustomRefinementIssue,
  armorCategorySchema,
  defineMessage,
  equipmentKindSchema,
  fieldValidationMessages,
  gearKindSchema,
  getContentTypeTerm,
  spellcastingGearKindSchema,
  toolCategorySchema,
  weaponCategorySchema,
} from '@rpg/contracts'

const equipmentContentTypeLabel = getContentTypeTerm('equipment').label

/** Sentinel for “any category” in single-select pool category fields (Radix Select rejects `''`). */
export const EQUIPMENT_POOL_CATEGORY_ANY = '__any__' as const

export const EQUIPMENT_GRANT_ITEM_KINDS = ['grant', 'choice'] as const

export const EQUIPMENT_GRANT_TARGET_SOURCES = ['equipment', 'proficiency_choice'] as const

export const EQUIPMENT_POOL_SOURCES = ['explicit', 'filtered'] as const

/** Equipment grant validation messages (tier 3 form overrides). */
export const equipmentGrantValidationMessages = {
  explicitPoolSlugsRequired: defineMessage(
    'validation.equipmentGrant.explicitPoolSlugsRequired',
    () => 'Specific item lists require at least one equipment item.',
    () => 'Missing pool equipment',
  ),
  filteredPoolKindRequired: defineMessage(
    'validation.equipmentGrant.filteredPoolKindRequired',
    () => 'Filtered pools require an equipment type.',
    () => 'Missing equipment type',
  ),
  proficiencyChoiceRequired: defineMessage(
    'validation.equipmentGrant.proficiencyChoiceRequired',
    () => 'Choose a proficiency choice for this grant.',
    () => 'Missing proficiency choice',
  ),
  missingProficiencyChoice: defineMessage<{ choiceId: string }>(
    'validation.equipmentGrant.missingProficiencyChoice',
    ({ choiceId }) => `Linked proficiency choice unavailable. Could not find "${choiceId}".`,
    () => 'Missing proficiency link',
  ),
  ineligibleProficiencyChoice: defineMessage(
    'validation.equipmentGrant.ineligibleProficiencyChoice',
    () =>
      'Linked proficiency choice is no longer eligible. It must be a tool choice that selects exactly one option.',
    () => 'Ineligible proficiency link',
  ),
}

export const grantedEquipmentItemFormSchema = z
  .object({
    itemKind: z.literal('grant'),
    grantTargetSource: z.enum(EQUIPMENT_GRANT_TARGET_SOURCES).default('equipment'),
    equipmentSlug: z.string().optional(),
    proficiencyChoiceId: z.string().optional(),
    quantity: z.coerce.number().int().min(1).default(1),
    equipped: z.boolean().optional(),
  })
  .superRefine((row, ctx) => {
    if (row.grantTargetSource === 'equipment' && !row.equipmentSlug?.trim()) {
      addCustomRefinementIssue(
        ctx,
        fieldValidationMessages.requiredSelect({ label: equipmentContentTypeLabel }),
        ['equipmentSlug'],
      )
    }

    if (row.grantTargetSource === 'proficiency_choice' && !row.proficiencyChoiceId?.trim()) {
      addCustomRefinementIssue(ctx, equipmentGrantValidationMessages.proficiencyChoiceRequired(), [
        'proficiencyChoiceId',
      ])
    }
  })

export const equipmentGrantChoiceItemFormSchema = z
  .object({
    itemKind: z.literal('choice'),
    choose: z.coerce.number().int().min(1).default(1),
    poolSource: z.enum(EQUIPMENT_POOL_SOURCES).default('filtered'),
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
  .superRefine((row, ctx) => {
    if (row.poolSource === 'explicit') {
      if (!row.poolEquipmentSlugs?.length) {
        addCustomRefinementIssue(
          ctx,
          equipmentGrantValidationMessages.explicitPoolSlugsRequired(),
          ['poolEquipmentSlugs'],
        )
      }
      return
    }

    if (!row.poolEquipmentKind) {
      addCustomRefinementIssue(ctx, equipmentGrantValidationMessages.filteredPoolKindRequired(), [
        'poolEquipmentKind',
      ])
    }
  })

export const equipmentGrantItemFormSchema = z.discriminatedUnion('itemKind', [
  grantedEquipmentItemFormSchema,
  equipmentGrantChoiceItemFormSchema,
])

export type EquipmentGrantItemForm = z.infer<typeof equipmentGrantItemFormSchema>

export type GrantedEquipmentItemForm = Extract<EquipmentGrantItemForm, { itemKind: 'grant' }>

export type EquipmentGrantChoiceItemForm = Extract<EquipmentGrantItemForm, { itemKind: 'choice' }>
