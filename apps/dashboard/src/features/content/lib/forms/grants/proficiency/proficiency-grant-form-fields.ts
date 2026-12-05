import {
  ARMOR_CATEGORIES,
  ARMOR_CATEGORY_ENTRIES,
  TOOL_CATEGORIES,
  TOOL_CATEGORY_ENTRIES,
  WEAPON_CATEGORIES,
  WEAPON_CATEGORY_ENTRIES,
} from '@rpg/contracts'
import {
  combineFieldVisibilityAll,
  toOptions,
  type FieldVisibility,
  type FormItem,
} from '@rpg/ui/form'

import { buildWeaponProficiencyGrantComboboxFilters } from '@/lib/forms/grant-sets/weapon-proficiency-combobox-filters.lib'

import type { ContentFormCtx } from '../../registry/content-form-registry'
import { grantFieldLabel } from '../grant-field-terms'
import {
  referenceArmorComboboxFieldOptions,
  referenceSkillFieldOptions,
  referenceToolComboboxFieldOptions,
  referenceWeaponComboboxFieldOptions,
} from '../../../form-options/content-field-option.lib'
import {
  GRANT_TOOL_PROFICIENCY_POOL_FIELD_NAMES,
  toolProficiencyPoolFormFields,
} from './tool-proficiency-pool-form-fields'
import {
  ARMOR_TRAINING_POOL_KIND_LABELS,
  ARMOR_TRAINING_SOURCE_LABELS,
  SKILL_PROFICIENCY_POOL_KIND_LABELS,
  SKILL_PROFICIENCY_SOURCE_LABELS,
  TOOL_PROFICIENCY_SOURCE_LABELS,
  WEAPON_PROFICIENCY_POOL_KIND_LABELS,
  WEAPON_PROFICIENCY_SOURCE_LABELS,
} from './proficiency-grant-form-labels'
import {
  armorTrainingPoolFormSchema,
  ARMOR_TRAINING_POOL_SOURCES,
  ARMOR_TRAINING_SOURCES,
  PROFICIENCY_POOL_CATEGORY_ANY,
  skillProficiencyPoolFormSchema,
  SKILL_PROFICIENCY_POOL_SOURCES,
  SKILL_PROFICIENCY_SOURCES,
  toolProficiencyPoolFormSchema,
  TOOL_PROFICIENCY_POOL_SOURCES,
  TOOL_PROFICIENCY_SOURCES,
  weaponProficiencyPoolFormSchema,
  WEAPON_PROFICIENCY_POOL_SOURCES,
  WEAPON_PROFICIENCY_SOURCES,
} from './proficiency-grant-form-schema'

export {
  armorTrainingCategoryFormSchema,
  armorTrainingItemFormSchema,
  armorTrainingPoolFormSchema,
  armorTrainingSpecificFormSchema,
  PROFICIENCY_POOL_CATEGORY_ANY,
  skillProficiencyItemFormSchema,
  skillProficiencyPoolFormSchema,
  skillProficiencySpecificFormSchema,
  toolProficiencyCategoryFormSchema,
  toolProficiencyItemFormSchema,
  toolProficiencyPoolFormSchema,
  toolProficiencySpecificFormSchema,
  weaponProficiencyCategoryFormSchema,
  weaponProficiencyItemFormSchema,
  weaponProficiencyPoolFormSchema,
  weaponProficiencySpecificFormSchema,
  ARMOR_TRAINING_POOL_SOURCES,
  ARMOR_TRAINING_SOURCES,
  SKILL_PROFICIENCY_POOL_SOURCES,
  SKILL_PROFICIENCY_SOURCES,
  TOOL_PROFICIENCY_POOL_SOURCES,
  TOOL_PROFICIENCY_SOURCES,
  WEAPON_PROFICIENCY_POOL_SOURCES,
  WEAPON_PROFICIENCY_SOURCES,
  type ArmorTrainingItemForm,
  type SkillProficiencyItemForm,
  type ToolProficiencyItemForm,
  type WeaponProficiencyItemForm,
} from './proficiency-grant-form-schema'

export { proficiencyGrantValidationMessages } from './proficiency-grant-validation-messages'

/** React keys for co-located pool inline sentences (outer `name`; segments still bind `choose`). */
export const WEAPON_PROFICIENCY_POOL_SENTENCE_FIELD_NAME = 'weaponProficiencyPoolSentence' as const
export const TOOL_PROFICIENCY_POOL_SENTENCE_FIELD_NAME = 'toolProficiencyPoolSentence' as const
export const SKILL_PROFICIENCY_POOL_SENTENCE_FIELD_NAME = 'skillProficiencyPoolSentence' as const
export const ARMOR_TRAINING_POOL_SENTENCE_FIELD_NAME = 'armorTrainingPoolSentence' as const

const weaponSourceOptions = toOptions(WEAPON_PROFICIENCY_SOURCES, WEAPON_PROFICIENCY_SOURCE_LABELS)
const toolSourceOptions = toOptions(TOOL_PROFICIENCY_SOURCES, TOOL_PROFICIENCY_SOURCE_LABELS)
const skillSourceOptions = toOptions(SKILL_PROFICIENCY_SOURCES, SKILL_PROFICIENCY_SOURCE_LABELS)
const armorSourceOptions = toOptions(ARMOR_TRAINING_SOURCES, ARMOR_TRAINING_SOURCE_LABELS)

const weaponPoolKindOptions = toOptions(
  WEAPON_PROFICIENCY_POOL_SOURCES,
  WEAPON_PROFICIENCY_POOL_KIND_LABELS,
)
const skillPoolKindOptions = toOptions(
  SKILL_PROFICIENCY_POOL_SOURCES,
  SKILL_PROFICIENCY_POOL_KIND_LABELS,
)
const armorPoolKindOptions = toOptions(ARMOR_TRAINING_POOL_SOURCES, ARMOR_TRAINING_POOL_KIND_LABELS)

const weaponCategoryOptions = toOptions(
  WEAPON_CATEGORIES,
  Object.fromEntries(
    WEAPON_CATEGORIES.map((category) => [category, WEAPON_CATEGORY_ENTRIES[category].label]),
  ) as Record<(typeof WEAPON_CATEGORIES)[number], string>,
)

const toolCategoryOptions = toOptions(
  TOOL_CATEGORIES,
  Object.fromEntries(
    TOOL_CATEGORIES.map((category) => [category, TOOL_CATEGORY_ENTRIES[category].label]),
  ) as Record<(typeof TOOL_CATEGORIES)[number], string>,
)

const armorCategoryOptions = toOptions(
  ARMOR_CATEGORIES,
  Object.fromEntries(
    ARMOR_CATEGORIES.map((category) => [category, ARMOR_CATEGORY_ENTRIES[category].label]),
  ) as Record<(typeof ARMOR_CATEGORIES)[number], string>,
)

function categoryOptionsWithAny(options: { value: string; label: string }[]) {
  return [{ value: PROFICIENCY_POOL_CATEGORY_ANY, label: 'Any' }, ...options]
}

function withGuard(
  visibility: FieldVisibility | undefined,
  guard?: FieldVisibility,
): FieldVisibility | undefined {
  if (!guard) return visibility
  if (!visibility) return guard
  return combineFieldVisibilityAll(guard, visibility)
}

function visibleForProficiencySource(source: string, guard?: FieldVisibility): FieldVisibility {
  return withGuard(
    {
      dependsOn: ['proficiencySource'],
      visibleWhen: (watched) => watched['proficiencySource'] === source,
    },
    guard,
  )!
}

function visibleForPoolSource(poolSource: string, guard?: FieldVisibility): FieldVisibility {
  return withGuard(
    {
      dependsOn: ['proficiencySource', 'poolSource'],
      visibleWhen: (watched) =>
        watched['proficiencySource'] === 'pool' && watched['poolSource'] === poolSource,
    },
    guard,
  )!
}

function proficiencySourceField(
  options: { value: string; label: string }[],
  guard?: FieldVisibility,
): FormItem {
  return {
    type: 'select',
    name: 'proficiencySource',
    label: 'Proficiency source',
    options,
    required: true,
    defaultValue: 'specific',
    visibility: guard,
    width: '1/2',
  }
}

// --- Weapon -----------------------------------------------------------------

function weaponProficiencyPoolFields(ctx: ContentFormCtx, guard?: FieldVisibility): FormItem[] {
  const weaponOptions = referenceWeaponComboboxFieldOptions(ctx.options?.equipment)

  return [
    {
      type: 'inlineSentence',
      name: WEAPON_PROFICIENCY_POOL_SENTENCE_FIELD_NAME,
      label: 'Weapon proficiency pool choice',
      labelVisibility: 'srOnly',
      visibility: visibleForProficiencySource('pool', guard),
      segments: [
        { kind: 'text', value: 'Character chooses', tone: 'label' },
        {
          kind: 'number',
          name: 'choose',
          min: 1,
          digits: 1,
          defaultValue: 1,
        },
        { kind: 'text', value: 'proficiency from', tone: 'label' },
        {
          kind: 'select',
          name: 'poolSource',
          options: weaponPoolKindOptions,
          width: 'lg',
          defaultValue: 'filtered',
          ariaLabel: 'Pool kind',
        },
      ],
    },
    {
      type: 'combobox',
      name: 'weaponProficiencyPoolSlugs',
      label: grantFieldLabel('weaponProficiencySlugs', { plural: true }),
      multiple: true,
      options: weaponOptions,
      filterSelects: buildWeaponProficiencyGrantComboboxFilters(),
      required: true,
      visibility: visibleForPoolSource('explicit', guard),
    },
    {
      type: 'select',
      name: 'weaponProficiencyPoolCategory',
      label: 'Weapon category',
      options: categoryOptionsWithAny(weaponCategoryOptions),
      defaultValue: PROFICIENCY_POOL_CATEGORY_ANY,
      visibility: visibleForPoolSource('filtered', guard),
      width: 'lg',
    },
  ]
}

export function weaponProficiencyGrantItemFields(
  ctx: ContentFormCtx,
  opts: ProficiencyGrantItemFieldsOptions = {},
): FormItem[] {
  const guard = opts.guardVisibility
  const weaponOptions = referenceWeaponComboboxFieldOptions(ctx.options?.equipment)

  return [
    proficiencySourceField(weaponSourceOptions, guard),
    {
      type: 'combobox',
      name: 'weaponProficiencySlugs',
      label: grantFieldLabel('weaponProficiencySlugs', { plural: true }),
      multiple: true,
      options: weaponOptions,
      filterSelects: buildWeaponProficiencyGrantComboboxFilters(),
      required: true,
      visibility: visibleForProficiencySource('specific', guard),
      width: 'full',
    },
    {
      type: 'chips',
      name: 'weaponProficiencyCategories',
      label: 'Weapon categories',
      options: weaponCategoryOptions,
      required: true,
      visibility: visibleForProficiencySource('category', guard),
    },
    ...weaponProficiencyPoolFields(ctx, guard),
  ]
}

// --- Tool -------------------------------------------------------------------

function toolProficiencyPoolFields(ctx: ContentFormCtx, guard?: FieldVisibility): FormItem[] {
  return toolProficiencyPoolFormFields(ctx, {
    names: GRANT_TOOL_PROFICIENCY_POOL_FIELD_NAMES,
    guard,
    proficiencySourceGuard: visibleForProficiencySource('pool', guard),
    sentenceName: TOOL_PROFICIENCY_POOL_SENTENCE_FIELD_NAME,
  })
}

export function toolProficiencyGrantItemFields(
  ctx: ContentFormCtx,
  opts: ProficiencyGrantItemFieldsOptions = {},
): FormItem[] {
  const guard = opts.guardVisibility
  const toolOptions = referenceToolComboboxFieldOptions(ctx.options?.equipment)

  return [
    proficiencySourceField(toolSourceOptions, guard),
    {
      type: 'combobox',
      name: 'toolProficiencySlugs',
      label: grantFieldLabel('toolProficiencySlugs', { plural: true }),
      multiple: true,
      options: toolOptions,
      required: true,
      visibility: visibleForProficiencySource('specific', guard),
      width: 'full',
    },
    {
      type: 'chips',
      name: 'toolProficiencyCategories',
      label: 'Tool categories',
      options: toolCategoryOptions,
      required: true,
      visibility: visibleForProficiencySource('category', guard),
    },
    ...toolProficiencyPoolFields(ctx, guard),
  ]
}

// --- Skill ------------------------------------------------------------------

function skillProficiencyPoolFields(ctx: ContentFormCtx, guard?: FieldVisibility): FormItem[] {
  const skillOptions = referenceSkillFieldOptions(ctx.options?.skills)

  return [
    {
      type: 'inlineSentence',
      name: SKILL_PROFICIENCY_POOL_SENTENCE_FIELD_NAME,
      label: 'Skill proficiency pool choice',
      labelVisibility: 'srOnly',
      visibility: visibleForProficiencySource('pool', guard),
      segments: [
        { kind: 'text', value: 'Character chooses', tone: 'label' },
        {
          kind: 'number',
          name: 'choose',
          min: 1,
          digits: 1,
          defaultValue: 1,
        },
        { kind: 'text', value: 'proficiency from', tone: 'label' },
        {
          kind: 'select',
          name: 'poolSource',
          options: skillPoolKindOptions,
          width: 'lg',
          defaultValue: 'explicit',
          ariaLabel: 'Pool kind',
        },
      ],
    },
    {
      type: 'chips',
      name: 'skillProficiencyPoolIds',
      label: grantFieldLabel('skillProficiencyIds', { plural: true }),
      options: skillOptions,
      required: true,
      visibility: visibleForPoolSource('explicit', guard),
    },
  ]
}

export function skillProficiencyGrantItemFields(
  ctx: ContentFormCtx,
  opts: ProficiencyGrantItemFieldsOptions = {},
): FormItem[] {
  const guard = opts.guardVisibility
  const skillOptions = referenceSkillFieldOptions(ctx.options?.skills)

  return [
    proficiencySourceField(skillSourceOptions, guard),
    {
      type: 'chips',
      name: 'skillProficiencyIds',
      label: grantFieldLabel('skillProficiencyIds', { plural: true }),
      options: skillOptions,
      required: true,
      visibility: visibleForProficiencySource('specific', guard),
    },
    ...skillProficiencyPoolFields(ctx, guard),
  ]
}

// --- Armor training ---------------------------------------------------------

function armorTrainingPoolFields(ctx: ContentFormCtx, guard?: FieldVisibility): FormItem[] {
  const armorOptions = referenceArmorComboboxFieldOptions(ctx.options?.equipment)

  return [
    {
      type: 'inlineSentence',
      name: ARMOR_TRAINING_POOL_SENTENCE_FIELD_NAME,
      label: 'Armor training pool choice',
      labelVisibility: 'srOnly',
      visibility: visibleForProficiencySource('pool', guard),
      segments: [
        { kind: 'text', value: 'Character chooses', tone: 'label' },
        {
          kind: 'number',
          name: 'choose',
          min: 1,
          digits: 1,
          defaultValue: 1,
        },
        { kind: 'text', value: 'training from', tone: 'label' },
        {
          kind: 'select',
          name: 'poolSource',
          options: armorPoolKindOptions,
          width: 'lg',
          defaultValue: 'filtered',
          ariaLabel: 'Pool kind',
        },
      ],
    },
    {
      type: 'combobox',
      name: 'armorTrainingPoolSlugs',
      label: grantFieldLabel('armorTrainingSlugs'),
      multiple: true,
      options: armorOptions,
      required: true,
      visibility: visibleForPoolSource('explicit', guard),
    },
    {
      type: 'select',
      name: 'armorTrainingPoolCategory',
      label: 'Armor category',
      options: categoryOptionsWithAny(armorCategoryOptions),
      defaultValue: PROFICIENCY_POOL_CATEGORY_ANY,
      visibility: visibleForPoolSource('filtered', guard),
      width: 'lg',
    },
  ]
}

export function armorTrainingGrantItemFields(
  ctx: ContentFormCtx,
  opts: ProficiencyGrantItemFieldsOptions = {},
): FormItem[] {
  const guard = opts.guardVisibility
  const armorOptions = referenceArmorComboboxFieldOptions(ctx.options?.equipment)

  return [
    proficiencySourceField(armorSourceOptions, guard),
    {
      type: 'combobox',
      name: 'armorTrainingSlugs',
      label: grantFieldLabel('armorTrainingSlugs'),
      multiple: true,
      options: armorOptions,
      required: true,
      visibility: visibleForProficiencySource('specific', guard),
      width: 'full',
    },
    {
      type: 'chips',
      name: 'armorTrainingCategories',
      label: 'Armor categories',
      options: armorCategoryOptions,
      required: true,
      visibility: visibleForProficiencySource('category', guard),
    },
    ...armorTrainingPoolFields(ctx, guard),
  ]
}

// --- Composed field builders ------------------------------------------------

export type ProficiencyGrantType =
  | 'weaponProficiency'
  | 'toolProficiency'
  | 'skillProficiency'
  | 'armorTraining'

export type ProficiencyGrantItemFieldsOptions = {
  /** AND-combined visibility guard applied to every proficiency grant field. */
  guardVisibility?: FieldVisibility
}

export function proficiencyGrantItemFields(
  grantType: ProficiencyGrantType,
  ctx: ContentFormCtx,
  opts: ProficiencyGrantItemFieldsOptions = {},
): FormItem[] {
  switch (grantType) {
    case 'weaponProficiency':
      return weaponProficiencyGrantItemFields(ctx, opts)
    case 'toolProficiency':
      return toolProficiencyGrantItemFields(ctx, opts)
    case 'skillProficiency':
      return skillProficiencyGrantItemFields(ctx, opts)
    case 'armorTraining':
      return armorTrainingGrantItemFields(ctx, opts)
  }
}

// Back-compat aliases for tests importing choice schemas by old names.
export const weaponProficiencyChoiceFormSchema = weaponProficiencyPoolFormSchema
export const toolProficiencyChoiceFormSchema = toolProficiencyPoolFormSchema
export const skillProficiencyChoiceFormSchema = skillProficiencyPoolFormSchema
export const armorTrainingChoiceFormSchema = armorTrainingPoolFormSchema
