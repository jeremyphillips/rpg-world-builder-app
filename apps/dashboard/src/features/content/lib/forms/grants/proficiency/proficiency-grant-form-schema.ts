import { z } from 'zod'
import {
  addCustomRefinementIssue,
  armorCategorySchema,
  skillSchema,
  toolCategorySchema,
  weaponCategorySchema,
} from '@rpg/contracts'

import { refineToolProficiencyPoolFormRow } from './tool-proficiency-pool-form-validation'
import { proficiencyGrantValidationMessages } from './proficiency-grant-validation-messages'

/** Sentinel for “any category” in filtered pool fields (Radix Select rejects `''`). */
export const PROFICIENCY_POOL_CATEGORY_ANY = '__any__' as const

export const WEAPON_PROFICIENCY_SOURCES = ['specific', 'category', 'pool'] as const
export const TOOL_PROFICIENCY_SOURCES = ['specific', 'category', 'pool'] as const
export const SKILL_PROFICIENCY_SOURCES = ['specific', 'pool'] as const
export const ARMOR_TRAINING_SOURCES = ['specific', 'category', 'pool'] as const

export const WEAPON_PROFICIENCY_POOL_SOURCES = ['explicit', 'filtered'] as const
export const TOOL_PROFICIENCY_POOL_SOURCES = ['explicit', 'filtered', 'any'] as const
export const SKILL_PROFICIENCY_POOL_SOURCES = ['explicit', 'any'] as const
export const ARMOR_TRAINING_POOL_SOURCES = ['explicit', 'filtered'] as const

export const weaponProficiencySpecificFormSchema = z.object({
  proficiencySource: z.literal('specific'),
  weaponProficiencySlugs: z.array(z.string().min(1)).min(1),
})

export const weaponProficiencyCategoryFormSchema = z.object({
  proficiencySource: z.literal('category'),
  weaponProficiencyCategories: z.array(weaponCategorySchema).min(1),
})

export const weaponProficiencyPoolFormSchema = z
  .object({
    proficiencySource: z.literal('pool'),
    choose: z.coerce.number().int().min(1).default(1),
    poolSource: z.enum(WEAPON_PROFICIENCY_POOL_SOURCES).default('filtered'),
    weaponProficiencyPoolSlugs: z.array(z.string().min(1)).optional(),
    weaponProficiencyPoolCategory: z
      .union([weaponCategorySchema, z.literal(PROFICIENCY_POOL_CATEGORY_ANY)])
      .optional(),
  })
  .superRefine((row, ctx) => {
    if (row.poolSource === 'explicit' && !row.weaponProficiencyPoolSlugs?.length) {
      addCustomRefinementIssue(
        ctx,
        proficiencyGrantValidationMessages.explicitPoolSlugsRequired(),
        ['weaponProficiencyPoolSlugs'],
      )
    }
  })

export const weaponProficiencyItemFormSchema = z.discriminatedUnion('proficiencySource', [
  weaponProficiencySpecificFormSchema,
  weaponProficiencyCategoryFormSchema,
  weaponProficiencyPoolFormSchema,
])

export type WeaponProficiencyItemForm = z.infer<typeof weaponProficiencyItemFormSchema>

export const toolProficiencySpecificFormSchema = z.object({
  proficiencySource: z.literal('specific'),
  toolProficiencySlugs: z.array(z.string().min(1)).min(1),
})

export const toolProficiencyCategoryFormSchema = z.object({
  proficiencySource: z.literal('category'),
  toolProficiencyCategories: z.array(toolCategorySchema).min(1),
})

export const toolProficiencyPoolFormSchema = z
  .object({
    proficiencySource: z.literal('pool'),
    choose: z.coerce.number().int().min(1).default(1),
    poolSource: z.enum(TOOL_PROFICIENCY_POOL_SOURCES).default('filtered'),
    toolProficiencyPoolSlugs: z.array(z.string().min(1)).optional(),
    toolProficiencyPoolCategories: z.array(toolCategorySchema).optional(),
    toolProficiencyPoolFilteredToolSlugs: z.array(z.string().min(1)).optional(),
  })
  .superRefine((row, ctx) => {
    refineToolProficiencyPoolFormRow(row, ctx, {
      slugPath: 'toolProficiencyPoolSlugs',
      categoriesPath: 'toolProficiencyPoolCategories',
      filteredSlugsPath: 'toolProficiencyPoolFilteredToolSlugs',
    })
  })

export const toolProficiencyItemFormSchema = z.discriminatedUnion('proficiencySource', [
  toolProficiencySpecificFormSchema,
  toolProficiencyCategoryFormSchema,
  toolProficiencyPoolFormSchema,
])

export type ToolProficiencyItemForm = z.infer<typeof toolProficiencyItemFormSchema>

export const skillProficiencySpecificFormSchema = z.object({
  proficiencySource: z.literal('specific'),
  skillProficiencyIds: z.array(skillSchema).min(1),
})

export const skillProficiencyPoolFormSchema = z
  .object({
    proficiencySource: z.literal('pool'),
    choose: z.coerce.number().int().min(1).default(1),
    poolSource: z.enum(SKILL_PROFICIENCY_POOL_SOURCES).default('explicit'),
    skillProficiencyPoolIds: z.array(skillSchema).optional(),
  })
  .superRefine((row, ctx) => {
    if (row.poolSource === 'explicit' && !row.skillProficiencyPoolIds?.length) {
      addCustomRefinementIssue(
        ctx,
        proficiencyGrantValidationMessages.explicitSkillPoolRequired(),
        ['skillProficiencyPoolIds'],
      )
    }
  })

export const skillProficiencyItemFormSchema = z.discriminatedUnion('proficiencySource', [
  skillProficiencySpecificFormSchema,
  skillProficiencyPoolFormSchema,
])

export type SkillProficiencyItemForm = z.infer<typeof skillProficiencyItemFormSchema>

export const armorTrainingSpecificFormSchema = z.object({
  proficiencySource: z.literal('specific'),
  armorTrainingSlugs: z.array(z.string().min(1)).min(1),
})

export const armorTrainingCategoryFormSchema = z.object({
  proficiencySource: z.literal('category'),
  armorTrainingCategories: z.array(armorCategorySchema).min(1),
})

export const armorTrainingPoolFormSchema = z
  .object({
    proficiencySource: z.literal('pool'),
    choose: z.coerce.number().int().min(1).default(1),
    poolSource: z.enum(ARMOR_TRAINING_POOL_SOURCES).default('filtered'),
    armorTrainingPoolSlugs: z.array(z.string().min(1)).optional(),
    armorTrainingPoolCategory: z
      .union([armorCategorySchema, z.literal(PROFICIENCY_POOL_CATEGORY_ANY)])
      .optional(),
  })
  .superRefine((row, ctx) => {
    if (row.poolSource === 'explicit' && !row.armorTrainingPoolSlugs?.length) {
      addCustomRefinementIssue(
        ctx,
        proficiencyGrantValidationMessages.explicitPoolSlugsRequired(),
        ['armorTrainingPoolSlugs'],
      )
    }
  })

export const armorTrainingItemFormSchema = z.discriminatedUnion('proficiencySource', [
  armorTrainingSpecificFormSchema,
  armorTrainingCategoryFormSchema,
  armorTrainingPoolFormSchema,
])

export type ArmorTrainingItemForm = z.infer<typeof armorTrainingItemFormSchema>
