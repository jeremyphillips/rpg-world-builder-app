import { createElement } from 'react'
import {
  ABILITY_ENTRIES,
  ARMOR_CATEGORY_ENTRIES,
  CREATURE_EFFECT_CIRCUMSTANCE_ENTRIES,
  CREATURE_ROLL_ADJUSTMENT_MODE_ENTRIES,
  CREATURE_ROLL_TARGET_ENTRIES,
  EFFECT_CONDITION_ENTRIES,
  EQUIPMENT_KIND_ENTRIES,
  GEAR_KIND_ENTRIES,
  ILLUMINATION_LEVEL_ENTRIES,
  MAGIC_ITEM_CATEGORY_ENTRIES,
  MAGIC_ITEM_RARITY_ENTRIES,
  SERVICE_CATEGORY_ENTRIES,
  SPELLCASTING_GEAR_KIND_ENTRIES,
  SPELLCASTING_FOCUS_GEAR_KINDS,
  VEHICLE_CATEGORY_ENTRIES,
  TOOL_CATEGORY_ENTRIES,
  WEAPON_CATEGORY_ENTRIES,
  FEAT_CATEGORY_ENTRIES,
  MOVEMENT_MODE_ENTRIES,
  MOVEMENT_BONUS_FEET,
  MOVEMENT_SPEED_FEET,
  SPELL_GRANT_AVAILABILITY_ENTRIES,
  getContentTypeTerm,
  formatSpellsGrantSentenceFromResolutions,
  formatLanguageChoiceGrantSentence,
  formatLanguageGrantSentence,
  formatCreatureRollAdjustmentSentence,
  MOVEMENT_OPERATION_ENTRIES,
  contentGrantSchema,
  createGrantRowId,
  type ContentGrant,
  type GrantGroup,
} from '@rpg/contracts'
import type { ArrayConfig, FieldOption, FormItem } from '@rpg/ui/form'

import {
  buildActiveDamageTypeFieldOptions,
  buildActiveLanguageCategoryFieldOptions,
  buildActiveLanguageFieldOptions,
  buildActiveSenseFieldOptions,
} from '@/features/vocabulary'
import {
  authoredSpellReferenceComboboxField,
  referenceArmorComboboxFieldOptions,
  referenceEquipmentFieldOptions,
  referenceFeatFieldOptions,
  referenceSkillFieldOptions,
  referenceToolComboboxFieldOptions,
  referenceWeaponComboboxFieldOptions,
  spellReferencePresentationFromCtx,
} from '../../form-options/content-field-option.lib'
import {
  SPELL_MINIMUM_REST_OPTIONS,
  SPELL_USE_COUNT_KIND_OPTIONS,
} from '../mechanics/effects/limited-use/limited-use-form.lib'
import { effectiveMaxFromCtx } from '../../form-options/content-campaign-rules'
import type { ContentFormCtx } from '../registry/content-form-registry'
import { grantFromPersistedFormValue } from './persisted-grant-form-schema'
import { GrantRowActionsSlot } from './components/form/slots/grant-row-actions.slot'

type GrantBinding = {
  label: string
  defaults?: Record<string, unknown>
  fields: FormItem[]
}

function options(entries: Record<string, { label: string }>): FieldOption[] {
  return Object.entries(entries).map(([value, { label }]) => ({ value, label }))
}

function equals(name: string, ...allowed: string[]) {
  return {
    dependsOn: [name],
    visibleWhen: (watched: Record<string, unknown>) =>
      allowed.some((value) => value === watched[name]),
  }
}

function textList(
  name: string,
  label: string,
  fieldOptions: FieldOption[],
  visibility?: ReturnType<typeof equals>,
): FormItem {
  return {
    type: 'combobox',
    name,
    label,
    options: fieldOptions,
    multiple: true,
    omitImplicitDefault: true,
    visibility,
  }
}

function selectField(
  name: string,
  label: string,
  fieldOptions: FieldOption[],
  visibility?: ReturnType<typeof equals>,
): FormItem {
  return { type: 'select', name, label, options: fieldOptions, visibility }
}

function restUseFields(path: string): FormItem[] {
  return [
    selectField(`${path}.count.kind`, 'Uses', [...SPELL_USE_COUNT_KIND_OPTIONS]),
    {
      type: 'number',
      name: `${path}.count.value`,
      label: 'Number of uses',
      min: 1,
      visibility: equals(`${path}.count.kind`, 'fixed'),
    },
    selectField(`${path}.recovery.minimumRest`, 'Restores after', [...SPELL_MINIMUM_REST_OPTIONS]),
  ]
}

const fixedGrant = equals('grant.kind', 'fixed')
const choiceGrant = equals('grant.kind', 'choice')
const explicitPool = equals('grant.pool.source', 'explicit')
const filteredPool = equals('grant.pool.source', 'filtered')
const equipmentGrant = equals('grant.kind', 'grant')
const fixedOrChoice = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'choice', label: 'Choice' },
]
const explicit = { value: 'explicit', label: 'Named options' }
const filtered = { value: 'filtered', label: 'Filtered options' }
const any = { value: 'any', label: 'Any eligible option' }
const singleUse = {
  kind: 'uses',
  count: { kind: 'fixed', value: 1 },
  recovery: { minimumRest: 'long' },
}

function choiceFields(sources: FieldOption[]): FormItem[] {
  return [
    {
      kind: 'group',
      visibility: choiceGrant,
      fields: [
        { type: 'number', name: 'grant.choose', label: 'Choose', min: 1 },
        selectField('grant.pool.source', 'Pool', sources),
      ],
    },
  ]
}

function proficiencyBinding(input: {
  label: string
  target: string
  targetOptions: FieldOption[]
  categories?: { singular: string; plural: string; options: FieldOption[]; multiplePool: boolean }
}): GrantBinding {
  const { label, target, targetOptions, categories } = input
  const categoryOptions = categories?.options ?? []
  return {
    label,
    defaults: { grant: { kind: 'fixed' } },
    fields: [
      selectField('grant.kind', 'Proficiency mode', fixedOrChoice),
      textList(`grant.${target}`, label, targetOptions, fixedGrant),
      ...choiceFields(
        categories
          ? [explicit, filtered, ...(categories.multiplePool ? [any] : [])]
          : [explicit, any],
      ),
      ...(categories
        ? [textList(`grant.${categories.plural}`, 'Categories', categoryOptions, fixedGrant)]
        : []),
      textList(
        `grant.pool.${target}`,
        'Named options',
        targetOptions,
        categories?.multiplePool
          ? equals('grant.pool.source', 'explicit', 'filtered')
          : explicitPool,
      ),
      ...(categories
        ? [
            categories.multiplePool
              ? textList(
                  `grant.pool.${categories.plural}`,
                  'Categories',
                  categoryOptions,
                  filteredPool,
                )
              : selectField(
                  `grant.pool.${categories.singular}`,
                  'Category',
                  categoryOptions,
                  filteredPool,
                ),
          ]
        : []),
    ],
  }
}

function equipmentModifiersField(): ArrayConfig {
  const kinds = [
    { label: 'Spellcasting focus', value: 'spellcasting_focus' },
    { label: 'Armor Class adjustment', value: 'armor_class' },
  ]
  return {
    kind: 'array',
    name: 'grant.modifiers',
    heading: { label: 'Item modifiers' },
    visibility: equipmentGrant,
    addAction: { label: 'Add modifier', layout: 'inline' },
    appendDefaults: () => ({ kind: 'armor_class', bonus: 1 }),
    fields: [
      selectField('kind', 'Modifier', kinds),
      selectField(
        'spellcastingGearKind',
        'Focus kind',
        SPELLCASTING_FOCUS_GEAR_KINDS.map((value) => ({
          value,
          label: SPELLCASTING_GEAR_KIND_ENTRIES[value].label,
        })),
        equals('kind', 'spellcasting_focus'),
      ),
      {
        type: 'number',
        name: 'bonus',
        label: 'Armor Class adjustment',
        visibility: equals('kind', 'armor_class'),
      },
    ],
  }
}

function equipmentBinding(ctx: ContentFormCtx): GrantBinding {
  const equipment = referenceEquipmentFieldOptions(ctx.options?.equipment)
  return {
    label: getContentTypeTerm('equipment').label,
    defaults: { grant: { kind: 'grant', quantity: 1 } },
    fields: [
      selectField('grant.kind', 'Equipment mode', [
        { value: 'grant', label: 'Fixed item' },
        fixedOrChoice[1]!,
      ]),
      {
        type: 'combobox',
        name: 'grant.equipmentSlug',
        label: 'Item',
        multiple: false,
        options: equipment,
        visibility: equipmentGrant,
      },
      {
        type: 'number',
        name: 'grant.quantity',
        label: 'Quantity',
        min: 1,
        visibility: equipmentGrant,
      },
      {
        type: 'checkbox',
        name: 'grant.equipped',
        omitImplicitDefault: true,
        label: 'Equip the item',
        visibility: equipmentGrant,
      },
      equipmentModifiersField(),
      ...choiceFields([explicit, filtered]),
      textList('grant.pool.equipmentSlugs', 'Named options', equipment, explicitPool),
      selectField(
        'grant.pool.equipmentKind',
        'Item kind',
        options(EQUIPMENT_KIND_ENTRIES),
        filteredPool,
      ),
      selectField(
        'grant.pool.toolCategory',
        'Tool category',
        options(TOOL_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'tool'),
      ),
      selectField(
        'grant.pool.weaponCategory',
        'Weapon category',
        options(WEAPON_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'weapon'),
      ),
      selectField(
        'grant.pool.armorCategory',
        'Armor category',
        options(ARMOR_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'armor'),
      ),
      selectField(
        'grant.pool.gearKind',
        'Gear category',
        options(GEAR_KIND_ENTRIES),
        equals('grant.pool.equipmentKind', 'adventuring_gear'),
      ),
      selectField(
        'grant.pool.spellcastingGearKind',
        'Spellcasting gear',
        options(SPELLCASTING_GEAR_KIND_ENTRIES),
        equals('grant.pool.equipmentKind', 'adventuring_gear'),
      ),
      selectField(
        'grant.pool.magicItemCategory',
        'Magic item category',
        options(MAGIC_ITEM_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'magic_item'),
      ),
      selectField(
        'grant.pool.magicItemRarity',
        'Magic item rarity',
        options(MAGIC_ITEM_RARITY_ENTRIES),
        equals('grant.pool.equipmentKind', 'magic_item'),
      ),
      selectField(
        'grant.pool.vehicleCategory',
        'Vehicle category',
        options(VEHICLE_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'vehicle'),
      ),
      selectField(
        'grant.pool.serviceCategory',
        'Service category',
        options(SERVICE_CATEGORY_ENTRIES),
        equals('grant.pool.equipmentKind', 'service'),
      ),
    ],
  }
}

function rollAdjustmentFields(): FormItem[] {
  return [
    selectField('mode', 'Roll adjustment', options(CREATURE_ROLL_ADJUSTMENT_MODE_ENTRIES)),
    {
      kind: 'array',
      name: 'rolls',
      heading: { label: 'Affected rolls' },
      addAction: { label: 'Add roll', layout: 'inline' },
      appendDefaults: () => ({ kind: 'saving-throw' }),
      fields: [
        selectField('kind', 'Roll', options(CREATURE_ROLL_TARGET_ENTRIES)),
        selectField(
          'ability',
          'Ability',
          options(ABILITY_ENTRIES),
          equals('kind', 'ability-check'),
        ),
        {
          type: 'text',
          name: 'skillId',
          label: 'Skill ID',
          visibility: equals('kind', 'ability-check'),
        },
      ],
    },
    {
      kind: 'group',
      name: 'circumstance',
      heading: { label: 'Circumstance' },
      optionalDisclosure: { intent: 'add', actionSubject: 'circumstance' },
      fields: [
        selectField(
          'circumstance.kind',
          'Circumstance',
          options(CREATURE_EFFECT_CIRCUMSTANCE_ENTRIES),
        ),
        selectField(
          'circumstance.conditionId',
          'Condition',
          options(EFFECT_CONDITION_ENTRIES),
          equals('circumstance.kind', 'vs-condition'),
        ),
        {
          type: 'number',
          name: 'circumstance.distanceFeet',
          label: 'Distance in feet',
          min: 0,
          visibility: equals('circumstance.kind', 'ally-adjacent-to-target'),
        },
        selectField(
          'circumstance.exposure.kind',
          'Light exposure',
          [
            { value: 'sunlight', label: 'Sunlight' },
            { value: 'illumination', label: 'Illumination' },
          ],
          equals('circumstance.kind', 'in-light'),
        ),
        selectField(
          'circumstance.exposure.level',
          'Illumination level',
          options(ILLUMINATION_LEVEL_ENTRIES),
          equals('circumstance.exposure.kind', 'illumination'),
        ),
      ],
    },
  ]
}

function grantBindings(ctx: ContentFormCtx) {
  const languageOptions = buildActiveLanguageFieldOptions(ctx.languageVocabulary)
  const damageTypes = buildActiveDamageTypeFieldOptions(ctx.damageTypeVocabulary)
  const damageField: FormItem = {
    type: 'combobox',
    name: 'damageTypes',
    label: 'Damage types',
    multiple: true,
    options: damageTypes,
  }
  return {
    sense: {
      label: 'Sense',
      defaults: { range: 60 },
      fields: [
        {
          type: 'select',
          name: 'type',
          label: 'Sense',
          options: buildActiveSenseFieldOptions(ctx.senseVocabulary),
          required: true,
        },
        { type: 'number', name: 'range', label: 'Range in feet', min: 0, required: true },
      ],
    },
    resistances: { label: 'Resistance', defaults: {}, fields: [damageField] },
    damageType: { label: 'Damage type', defaults: {}, fields: [damageField] },
    languages: {
      label: 'Language',
      defaults: {},
      fields: [
        {
          type: 'combobox',
          name: 'languageIds',
          label: 'Languages',
          multiple: true,
          options: languageOptions,
          required: true,
        },
      ],
    },
    languageChoice: {
      label: 'Language choice',
      defaults: { choose: 1 },
      fields: [
        { type: 'number', name: 'choose', label: 'Number of languages', min: 1, required: true },
        {
          type: 'combobox',
          name: 'from',
          omitImplicitDefault: true,
          label: 'Select languages',
          multiple: true,
          options: languageOptions,
        },
        {
          type: 'chips',
          name: 'categories',
          omitImplicitDefault: true,
          label: 'Language lists',
          multiple: true,
          options: buildActiveLanguageCategoryFieldOptions(ctx.languageVocabulary),
        },
      ],
    },
    movement: {
      label: 'Movement',
      defaults: { operation: 'set', mode: 'walk', feet: 30 },
      fields: [
        {
          type: 'select',
          name: 'mode',
          label: 'Movement mode',
          options: options(MOVEMENT_MODE_ENTRIES),
        },
        {
          type: 'select',
          name: 'operation',
          label: 'Operation',
          options: options(MOVEMENT_OPERATION_ENTRIES),
        },
        {
          type: 'number',
          name: 'feet',
          label: 'Feet',
          min: Math.min(...MOVEMENT_BONUS_FEET),
          max: Math.max(...MOVEMENT_SPEED_FEET),
          visibility: equals('operation', 'set', 'increase'),
        },
        {
          type: 'select',
          name: 'matchMode',
          label: 'Match speed',
          options: options(MOVEMENT_MODE_ENTRIES),
          visibility: equals('operation', 'match'),
        },
        { type: 'text', name: 'condition', label: 'Condition' },
      ],
    },
    exclusiveGrantChoice: {
      label: 'Exclusive grant choice',
      defaults: { options: [] },
      fields: [],
    },
    featChoice: {
      label: `${getContentTypeTerm('feats').label} choice`,
      defaults: { category: 'origin', choose: 1 },
      fields: [
        {
          type: 'select',
          name: 'category',
          label: 'Category',
          options: options(FEAT_CATEGORY_ENTRIES),
          required: true,
        },
        { type: 'number', name: 'choose', label: 'Number of feats', min: 1, required: true },
        {
          type: 'checkbox',
          name: 'replaceable',
          omitImplicitDefault: true,
          label: 'Replaceable at later levels',
        },
        {
          type: 'checkbox',
          name: 'allowAnyQualifying',
          omitImplicitDefault: true,
          label: 'Allow any qualifying feat',
          visibility: equals('category', 'general', 'epic-boon'),
        },
        textList(
          'recommendedFeatIds',
          `Recommended ${getContentTypeTerm('feats').label.toLowerCase()}`,
          referenceFeatFieldOptions(ctx.options?.feats),
        ),
      ],
    },
    spells: {
      label: 'Spell grant',
      defaults: { casting: { mode: 'free_cast' } },
      fields: [
        {
          type: 'select',
          name: 'ability',
          label: 'Spellcasting ability',
          options: options(ABILITY_ENTRIES),
          required: true,
        },
        authoredSpellReferenceComboboxField(ctx, {
          name: 'spellIds',
          label: getContentTypeTerm('spells').label,
          multiple: true,
          required: true,
        }),
        {
          type: 'select',
          name: 'availability',
          label: 'Availability',
          options: options(SPELL_GRANT_AVAILABILITY_ENTRIES),
          clearable: true,
        },
        {
          kind: 'group',
          name: 'casting',
          heading: { label: 'Free cast' },
          optionalDisclosure: { intent: 'add', actionSubject: 'free cast' },
          fields: [
            selectField('casting.mode', 'Casting mode', [
              { value: 'free_cast', label: 'Free cast' },
            ]),
            {
              type: 'checkbox',
              name: 'casting.allowsSlotCasting',
              omitImplicitDefault: true,
              label: 'Allow casting with spell slots',
            },
            {
              kind: 'group',
              name: 'casting.limitedUse',
              heading: { label: 'Limited use' },
              optionalDisclosure: { intent: 'add', actionSubject: 'use limit' },
              fields: [
                selectField('casting.limitedUse.kind', 'Use limit', [
                  { value: 'uses', label: 'Uses per rest' },
                ]),
                ...restUseFields('casting.limitedUse'),
              ],
            },
          ],
        },
      ],
    },
    armorTraining: proficiencyBinding({
      label: 'Armor training',
      target: 'armorSlugs',
      targetOptions: referenceArmorComboboxFieldOptions(ctx.options?.equipment),
      categories: {
        singular: 'armorCategory',
        plural: 'armorCategories',
        options: options(ARMOR_CATEGORY_ENTRIES),
        multiplePool: false,
      },
    }),
    skillProficiency: proficiencyBinding({
      label: 'Skill proficiency',
      target: 'skillIds',
      targetOptions: referenceSkillFieldOptions(ctx.options?.skills),
    }),
    weaponProficiency: proficiencyBinding({
      label: 'Weapon proficiency',
      target: 'weaponSlugs',
      targetOptions: referenceWeaponComboboxFieldOptions(ctx.options?.equipment),
      categories: {
        singular: 'weaponCategory',
        plural: 'weaponCategories',
        options: options(WEAPON_CATEGORY_ENTRIES),
        multiplePool: false,
      },
    }),
    toolProficiency: proficiencyBinding({
      label: 'Tool proficiency',
      target: 'toolSlugs',
      targetOptions: referenceToolComboboxFieldOptions(ctx.options?.equipment),
      categories: {
        singular: 'toolCategory',
        plural: 'toolCategories',
        options: options(TOOL_CATEGORY_ENTRIES),
        multiplePool: true,
      },
    }),
    equipment: equipmentBinding(ctx),
    rollAdjustment: {
      label: 'Roll adjustment',
      defaults: { mode: 'advantage', rolls: [] },
      fields: rollAdjustmentFields(),
    },
    saveOutcomeOverride: {
      label: 'Saving throw success',
      defaults: { outcome: 'success', limitedUse: singleUse },
      fields: restUseFields('limitedUse'),
    },
  } satisfies Record<ContentGrant['kind'], GrantBinding>
}

function grantRows(ctx: ContentFormCtx): ArrayConfig {
  const bindings: Record<ContentGrant['kind'], GrantBinding> = grantBindings(ctx)
  const kinds = contentGrantSchema.options.flatMap((schema) =>
    'shape' in schema
      ? [schema.shape.kind.value]
      : schema.options.map((option) => option.shape.kind.value),
  )
  const uniqueKinds = [...new Set(kinds)]
  const spellReferences = spellReferencePresentationFromCtx(ctx)
  return {
    kind: 'array',
    name: 'grants',
    keyName: 'formKey',
    heading: { label: 'Grants' },
    fields: [],
    addAction: {
      label: 'Add grant',
      layout: 'inline',
      menu: {
        enableSearch: false,
        groups: [],
        items: uniqueKinds.flatMap((kind) => {
          const binding = bindings[kind]
          if (!binding.defaults) return []
          return [
            {
              id: kind,
              label: binding.label,
              appendDefaults: () => ({
                ...structuredClone(binding.defaults),
                kind,
                id: createGrantRowId(),
              }),
            },
          ]
        }),
      },
    },
    item: {
      collapsible: true,
      remove: ({ index, row, getValues, removeAt }) => {
        const grants = getValues('grants') as ContentGrant[]
        if (grants.length > 1) {
          removeAt('grants', index)
          return
        }
        const groups = getValues('../../grantGroups') as GrantGroup[] | undefined
        const id = (row as ContentGrant | undefined)?.id
        const groupIndex = groups?.findIndex((group) => group.grants[0]?.id === id) ?? -1
        if (groupIndex >= 0) removeAt('../../grantGroups', groupIndex)
      },
      beforeRemove: {
        name: 'grantActions',
        render: () => createElement(GrantRowActionsSlot),
      },
      header: {
        fallback: (index) => `Grant ${index + 1}`,
        primary: (row) => {
          const kind = row.kind as ContentGrant['kind']
          const parsed = contentGrantSchema.safeParse(grantFromPersistedFormValue(row))
          if (parsed.success) {
            const grant = parsed.data
            if (grant.kind === 'spells') {
              return formatSpellsGrantSentenceFromResolutions(
                grant,
                spellReferences.outcomes(grant.spellIds),
              )
            }
            if (grant.kind === 'languageChoice') return formatLanguageChoiceGrantSentence(grant)
            if (grant.kind === 'languages') return formatLanguageGrantSentence(grant.languageIds)
            if (grant.kind === 'rollAdjustment') return formatCreatureRollAdjustmentSentence(grant)
          }
          return Object.hasOwn(bindings, kind) ? bindings[kind].label : undefined
        },
      },
      renderRowVariantFields: true,
      rowVariantTopology: {
        variants: Object.fromEntries(uniqueKinds.map((kind) => [kind, bindings[kind].fields])),
      },
    },
  }
}

function nextGrantGroupUnlock(
  groups: GrantGroup[],
  maxLevel: number,
): { level: number } | undefined {
  if (!groups.some((group) => group.unlock === undefined)) return undefined
  const levels = new Set(groups.map((group) => group.unlock?.level))
  const level = Array.from({ length: maxLevel }, (_, index) => index + 1).find(
    (candidate) => !levels.has(candidate),
  )
  return level === undefined ? undefined : { level }
}

function grantGroupMenuItems(rows: unknown[], maxLevel: number) {
  const groups = rows as GrantGroup[]
  const unlock = nextGrantGroupUnlock(groups, maxLevel)
  const full = !unlock && groups.some((group) => group.unlock === undefined)
  return [
    {
      id: 'new',
      label: 'New grant group',
      disabled: full,
      appendDefaults: { grants: [], ...(unlock ? { unlock } : {}) },
    },
    ...groups.map((group, index) => ({
      id: `duplicate-${index}`,
      label: group.unlock
        ? `Duplicate level ${group.unlock.level} grants`
        : 'Duplicate grants when gained',
      disabled: full || !group.grants.length,
      appendDefaults: () => ({
        ...(unlock ? { unlock } : {}),
        grants: group.grants.map((grant) => ({
          ...structuredClone(grant),
          id: createGrantRowId(),
        })),
      }),
    })),
  ]
}

/** Direct controls for the persisted grant-group envelope and its atomic rows. */
export function persistedGrantGroupField(ctx: ContentFormCtx = {}): ArrayConfig {
  const maxLevel = effectiveMaxFromCtx(ctx)
  return {
    kind: 'array',
    name: 'grantGroups',
    heading: { label: 'Grant groups' },
    addAction: {
      label: 'Add grant group',
      layout: 'inline',
      menu: {
        enableSearch: false,
        groups: [],
        items: grantGroupMenuItems([], maxLevel),
        resolveItems: (_watched, rows) => grantGroupMenuItems(rows, maxLevel),
      },
    },
    item: {
      reorder: false,
      collapsible: false,
      header: {
        fallback: (index) => `Grant group ${index + 1}`,
        primary: (row) => {
          const unlock = row.unlock as { level?: number } | undefined
          return unlock?.level === undefined ? 'When gained' : `Level ${unlock.level}`
        },
      },
    },
    fields: [
      {
        kind: 'group',
        name: 'unlock',
        heading: { label: 'Unlock level' },
        optionalDisclosure: { intent: 'add', actionSubject: 'unlock level' },
        fields: [
          {
            type: 'number',
            name: 'unlock.level',
            label: 'Unlock level',
            min: 1,
            max: maxLevel,
          },
        ],
      },
      grantRows(ctx),
    ],
  }
}
