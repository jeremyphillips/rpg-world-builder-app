import {
  ARMOR_CATEGORIES,
  ARMOR_CATEGORY_ENTRIES,
  CLASS_HIT_DICE,
  NPC_WEALTH_TIER_IDS,
  WEAPON_CATEGORIES,
  WEAPON_CATEGORY_ENTRIES,
  formatHitDie,
  getNpcWealthTierEntry,
  getNpcWealthTierLabel,
  type NpcWealthTierId,
  getSpeciesTraitSectionLabel,
  type hitDieSchema,
  type levelZeroProficiencyBonusSchema,
} from '@rpg/contracts'
import type { z } from 'zod'
import { toOptions, type FieldOption, type FormItem } from '@rpg/ui/form'
import type { LevelZeroNpcsFormSchemaValues } from './level-zero-npc-form-schema'

import {
  wealthGrantMoneyField,
  type WealthGrantMoneyForm,
} from '@/lib/forms/wealth-grant-form-fields'

import { languageGrantItemsField } from './language-grant-form-fields'
import { standardArrayFormFields } from '@/lib/forms/standard-array-form-fields'
import { weaponProficiencyGrantSetField } from '@/lib/forms/grant-sets/weapon-proficiency-grant-field'
import { levelZeroArmorProficiencyGrantSetField } from '@/lib/forms/grant-sets/level-zero-armor-proficiency-grant-field'

export {
  levelZeroArmorProficienciesFormSchema,
  levelZeroLanguageProficienciesFormSchema,
  levelZeroNpcsFormSchema,
  levelZeroWeaponProficienciesFormSchema,
} from './level-zero-npc-form-schema'

export const LEVEL_ZERO_NPCS_ENABLED = 'levelZeroNpcsEnabled' as const

export const LEVEL_ZERO_ARMOR_MODE = 'levelZeroArmorGrantMode' as const
export const LEVEL_ZERO_ARMOR_CATEGORIES_PATH = 'levelZeroArmorProficiencies.categories' as const
export const LEVEL_ZERO_ARMOR_ITEMS_PATH = 'levelZeroArmorProficiencies.items' as const

export const LEVEL_ZERO_WEAPON_MODE = 'levelZeroWeaponGrantMode' as const
export const LEVEL_ZERO_WEAPON_CATEGORIES_PATH = 'levelZeroWeaponProficiencies.categories' as const
export const LEVEL_ZERO_WEAPON_ITEMS_PATH = 'levelZeroWeaponProficiencies.items' as const

export const LEVEL_ZERO_LANGUAGE_ITEMS_PATH = 'levelZeroLanguageProficiencies.items' as const

export const LEVEL_ZERO_WEALTH_TIER_FIELD_PATHS = {
  poor: 'levelZeroWealthTierPoor',
  modest: 'levelZeroWealthTierModest',
  comfortable: 'levelZeroWealthTierComfortable',
  wealthy: 'levelZeroWealthTierWealthy',
} as const satisfies Record<NpcWealthTierId, string>

const hitDieOptions: FieldOption[] = CLASS_HIT_DICE.map((face) => ({
  value: String(face),
  label: formatHitDie(face),
}))

const armorCategoryOptions = toOptions(
  ARMOR_CATEGORIES,
  Object.fromEntries(ARMOR_CATEGORIES.map((c) => [c, ARMOR_CATEGORY_ENTRIES[c].label])) as Record<
    (typeof ARMOR_CATEGORIES)[number],
    string
  >,
)

const weaponCategoryOptions = toOptions(
  WEAPON_CATEGORIES,
  Object.fromEntries(WEAPON_CATEGORIES.map((c) => [c, WEAPON_CATEGORY_ENTRIES[c].label])) as Record<
    (typeof WEAPON_CATEGORIES)[number],
    string
  >,
)

const PROFICIENCY_BONUS_OPTIONS: FieldOption[] = [
  { value: '0', label: 'None' },
  { value: '1', label: '+1' },
  { value: '2', label: '+2' },
]

export type LevelZeroNpcsFormValues = LevelZeroNpcsFormSchemaValues & {
  levelZeroBaseHitDie: z.infer<typeof hitDieSchema>
  levelZeroProficiencyBonus: z.infer<typeof levelZeroProficiencyBonusSchema>
  levelZeroWealthTierPoor?: WealthGrantMoneyForm
  levelZeroWealthTierModest?: WealthGrantMoneyForm
  levelZeroWealthTierComfortable?: WealthGrantMoneyForm
  levelZeroWealthTierWealthy?: WealthGrantMoneyForm
}

export type LevelZeroNpcsFieldOptions = {
  languageOptions: FieldOption[]
  armorOptions: FieldOption[]
  weaponOptions: FieldOption[]
}

/** Level 0 NPC campaign configuration fields — shared language and grant-set factories. */
export function levelZeroNpcsFields({
  languageOptions,
  armorOptions,
  weaponOptions,
}: LevelZeroNpcsFieldOptions): FormItem[] {
  return [
    {
      kind: 'group',
      heading: {
        label: 'Level 0 NPCs',
        hint: 'Baseline stats and proficiencies for classless Level 0 NPCs.',
      },
      fields: [
        {
          kind: 'dependent',
          controller: {
            type: 'switch',
            name: LEVEL_ZERO_NPCS_ENABLED,
            label: 'Allow',
            hint: 'Enable level 0 NPC configuration for this campaign.',
            defaultValue: true,
          },
          dependents: {
            fields: [
              standardArrayFormFields({
                name: 'levelZeroStandardArray',
                label: 'Standard array',
                hint: 'Sets the six fixed ability scores used when generating Level 0 NPCs.',
              }),
              {
                kind: 'row',
                fields: [
                  {
                    type: 'select',
                    name: 'levelZeroBaseHitDie',
                    label: 'Base hit die',
                    hint: {
                      text: 'Hit die used for level 0 NPC hit points.',
                      position: 'below-control',
                    },
                    options: hitDieOptions,
                    width: '1/2',
                    digits: 4,
                  },
                  {
                    type: 'select',
                    name: 'levelZeroProficiencyBonus',
                    label: 'Proficiency bonus',
                    hint: {
                      text: 'Proficiency bonus applied to level 0 NPCs.',
                      position: 'below-control',
                    },
                    options: PROFICIENCY_BONUS_OPTIONS,
                    width: '1/2',
                    digits: 4,
                  },
                ],
              },
              {
                type: 'switch',
                name: 'levelZeroRetainSpeciesTraits',
                label: getSpeciesTraitSectionLabel(),
                hint: 'Grant traits from the NPC species.',
                defaultValue: true,
                separator: 'subtle',
              },
              levelZeroArmorProficiencyGrantSetField({
                modeFieldName: LEVEL_ZERO_ARMOR_MODE,
                categoriesPath: LEVEL_ZERO_ARMOR_CATEGORIES_PATH,
                itemsPath: LEVEL_ZERO_ARMOR_ITEMS_PATH,
                label: 'Armor proficiencies',
                hint: 'Armor training granted to every level 0 NPC.',
                categoryOptions: armorCategoryOptions,
                itemOptions: armorOptions,
                categoriesLabel: 'Armor categories',
                itemsLabel: 'Specific armor',
                separator: 'subtle',
              }),
              weaponProficiencyGrantSetField({
                modeFieldName: LEVEL_ZERO_WEAPON_MODE,
                categoriesPath: LEVEL_ZERO_WEAPON_CATEGORIES_PATH,
                itemsPath: LEVEL_ZERO_WEAPON_ITEMS_PATH,
                label: 'Weapon proficiencies',
                hint: 'Weapon training granted to every level 0 NPC.',
                categoryOptions: weaponCategoryOptions,
                itemOptions: weaponOptions,
                categoriesLabel: 'Weapon categories',
                itemsLabel: 'Specific weapons',
                separator: 'subtle',
              }),
              languageGrantItemsField({
                path: LEVEL_ZERO_LANGUAGE_ITEMS_PATH,
                label: 'Shared languages',
                introText: 'Every level 0 NPC receives these languages:',
                languageOptions,
              }),
              {
                type: 'switch',
                name: 'levelZeroRetainSpeciesLanguages',
                label: 'Species languages',
                hint: "Grant languages from the NPC's species language affinities.",
                defaultValue: true,
                separator: 'subtle',
              },
              {
                kind: 'group',
                heading: {
                  label: 'Wealth tiers',
                  hint: 'Wealth tiers represent starting liquid funds, not total assets, property, income, or social class.',
                },
                fields: NPC_WEALTH_TIER_IDS.map((tierId) => {
                  const [field] = wealthGrantMoneyField(LEVEL_ZERO_WEALTH_TIER_FIELD_PATHS[tierId])
                  return {
                    ...field!,
                    label: getNpcWealthTierLabel(tierId),
                    hint: getNpcWealthTierEntry(tierId)?.description,
                    separator: 'subtle' as const,
                  }
                }),
              },
            ],
          },
        },
      ],
    },
  ]
}
