import { z } from 'zod'
import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'

import { characterValidationMessages } from '../character-messages'
import { armorCategorySchema } from '../../../vocab/armor/category'
import { toolCategorySchema } from '../../../vocab/equipment/tool-category'
import { creatureLanguageProficiencyEntrySchema } from '../../../content/creature/proficiencies/proficiencies'
import { weaponCategorySchema } from '../../../vocab/weapon/category'
import { skillSchema } from '../../../content/skill-proficiency'
import { characterSelectionSourcesSchema } from './selection-sources'

/**
 * Stored character proficiency row shapes (`character.proficiencies`).
 *
 * Schemas and types only — merge/dedupe assembly for languages lives in
 * {@link ./languages.ts}; builder finalize orchestration lives under
 * `character-builder/assembly/` (see `runtime-resolution-boundaries.md`).
 */
// ---------------------------------------------------------------------------
// Proficiencies
// ---------------------------------------------------------------------------

import { PROFICIENCY_RANK_IDS, proficiencyRankSchema } from '../../../vocab/proficiency'

export const CHARACTER_SKILL_TOOL_PROFICIENCY_RANKS = PROFICIENCY_RANK_IDS

export const characterSkillToolProficiencyRankSchema = proficiencyRankSchema

export type CharacterSkillToolProficiencyRank = z.infer<
  typeof characterSkillToolProficiencyRankSchema
>

export const CHARACTER_WEAPON_PROFICIENCY_RANKS = ['proficient', 'mastery'] as const

export const characterWeaponProficiencyRankSchema = z.enum(CHARACTER_WEAPON_PROFICIENCY_RANKS)

export type CharacterWeaponProficiencyRank = z.infer<typeof characterWeaponProficiencyRankSchema>

export const characterSkillProficiencyEntrySchema = z.object({
  skill: skillSchema,
  rank: characterSkillToolProficiencyRankSchema,
  sources: characterSelectionSourcesSchema,
})

export type CharacterSkillProficiencyEntry = z.infer<typeof characterSkillProficiencyEntrySchema>

export const characterToolProficiencyEntrySchema = z
  .object({
    toolId: z.string().min(1).optional(),
    toolCategory: toolCategorySchema.optional(),
    rank: characterSkillToolProficiencyRankSchema,
    sources: characterSelectionSourcesSchema,
  })
  .superRefine((val, ctx) => {
    if ((val.toolId === undefined) === (val.toolCategory === undefined)) {
      addCustomRefinementIssue(ctx, characterValidationMessages.toolProficiencyExclusiveTarget(), [
        'toolId',
      ])
    }
  })

export type CharacterToolProficiencyEntry = z.infer<typeof characterToolProficiencyEntrySchema>

export const characterWeaponProficiencyEntrySchema = z
  .object({
    weaponId: z.string().min(1).optional(),
    weaponCategory: weaponCategorySchema.optional(),
    rank: characterWeaponProficiencyRankSchema,
    sources: characterSelectionSourcesSchema,
  })
  .superRefine((val, ctx) => {
    if ((val.weaponId === undefined) === (val.weaponCategory === undefined)) {
      addCustomRefinementIssue(
        ctx,
        characterValidationMessages.weaponProficiencyExclusiveTarget(),
        ['weaponId'],
      )
    }
  })

export type CharacterWeaponProficiencyEntry = z.infer<typeof characterWeaponProficiencyEntrySchema>

export const characterArmorProficiencyEntrySchema = z.object({
  armorCategory: armorCategorySchema,
  sources: characterSelectionSourcesSchema,
})

export type CharacterArmorProficiencyEntry = z.infer<typeof characterArmorProficiencyEntrySchema>

export const characterLanguageProficiencyEntrySchema =
  creatureLanguageProficiencyEntrySchema.extend({
    sources: characterSelectionSourcesSchema,
    notes: z.string().optional(),
  })

export type CharacterLanguageProficiencyEntry = z.infer<
  typeof characterLanguageProficiencyEntrySchema
>

export const characterProficienciesSchema = z.object({
  skills: z.array(characterSkillProficiencyEntrySchema).default([]),
  weapons: z.array(characterWeaponProficiencyEntrySchema).default([]),
  armor: z.array(characterArmorProficiencyEntrySchema).default([]),
  tools: z.array(characterToolProficiencyEntrySchema).default([]),
  languages: z.array(characterLanguageProficiencyEntrySchema).default([]),
})

export type CharacterProficiencies = z.infer<typeof characterProficienciesSchema>
