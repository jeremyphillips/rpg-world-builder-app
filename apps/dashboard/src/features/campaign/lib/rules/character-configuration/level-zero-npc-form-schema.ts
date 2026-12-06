import { z } from 'zod'
import {
  hitDieSchema,
  levelZeroProficiencyBonusSchema,
  WEALTH_GRANT_DENOMINATIONS,
} from '@rpg/contracts'

import { ARMOR_PROFICIENCY_GRANT_MODES } from '@/lib/forms/grant-sets/armor-proficiency-grant-mode.lib'
import { WEAPON_PROFICIENCY_GRANT_MODES } from '@/lib/forms/grant-sets/weapon-proficiency-grant-mode.lib'

export const levelZeroArmorProficienciesFormSchema = z.object({
  categories: z.array(z.string()),
  items: z.array(z.string()),
})

export const levelZeroWeaponProficienciesFormSchema = z.object({
  categories: z.array(z.string()),
  items: z.array(z.string()),
})

export const levelZeroLanguageProficienciesFormSchema = z.object({
  items: z.array(z.string()),
})

const levelZeroWealthTierMoneySchema = z.object({
  amount: z.coerce.number().min(0),
  currency: z.enum(WEALTH_GRANT_DENOMINATIONS),
})

export const levelZeroNpcsFormSchema = z.object({
  levelZeroNpcsEnabled: z.boolean(),
  levelZeroBaseHitDie: z.coerce.number().pipe(hitDieSchema),
  levelZeroProficiencyBonus: z.coerce.number().pipe(levelZeroProficiencyBonusSchema),
  levelZeroRetainSpeciesTraits: z.boolean(),
  levelZeroArmorGrantMode: z.enum(ARMOR_PROFICIENCY_GRANT_MODES),
  levelZeroArmorProficiencies: levelZeroArmorProficienciesFormSchema,
  levelZeroWeaponGrantMode: z.enum(WEAPON_PROFICIENCY_GRANT_MODES),
  levelZeroWeaponProficiencies: levelZeroWeaponProficienciesFormSchema,
  levelZeroLanguageProficiencies: levelZeroLanguageProficienciesFormSchema,
  levelZeroRetainSpeciesLanguages: z.boolean(),
  levelZeroWealthTierPoor: levelZeroWealthTierMoneySchema,
  levelZeroWealthTierModest: levelZeroWealthTierMoneySchema,
  levelZeroWealthTierComfortable: levelZeroWealthTierMoneySchema,
  levelZeroWealthTierWealthy: levelZeroWealthTierMoneySchema,
  levelZeroStandardArray: z.array(z.coerce.number().int()).length(6),
})

export type LevelZeroNpcsFormSchemaValues = z.infer<typeof levelZeroNpcsFormSchema>
