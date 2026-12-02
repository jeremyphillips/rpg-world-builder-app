import { z } from 'zod'
import { createElement } from 'react'
import {
  SPELLCASTING_FOCUS_GEAR_KINDS,
  SPELLCASTING_GEAR_KIND_ENTRIES,
  addCustomRefinementIssue,
  choiceOptionTitle,
  defineMessage,
  formatStartingEquipmentOptionCompactSummary,
  getSpellcastingGearKindLabel,
  spellcastingFocusGearKindSchema,
} from '@rpg/contracts'
import { toOptions, type FieldOption, type FieldVisibility, type FormItem } from '@rpg/ui/form'

import {
  wealthGrantMoneyField,
  wealthGrantMoneyFromForm,
} from '../../../lib/forms/fields/content-economy-form-fields'
import { equipmentReferenceScopeFromContentFormCtx } from '@/lib/content-form-equipment-reference-scope.lib'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { buildGrantEquipmentReferencePresentationFromAuthoring } from '../../../lib/forms/grants/grant-row-presentation.lib'
import {
  equipmentGrantChoiceItemFormSchema,
  equipmentGrantItemFields,
  equipmentGrantValidationMessages,
  grantedEquipmentItemFormSchema,
  EQUIPMENT_GRANT_ITEM_KINDS,
} from '../../../lib/forms/grants/equipment/equipment-grant-form-fields'
import {
  INELIGIBLE_PROFICIENCY_CHOICE_ERROR,
  STARTING_EQUIPMENT_GRANT_ITEM_KIND_LABELS,
  STARTING_EQUIPMENT_GRANT_TARGET_SOURCE_LABELS,
} from '../../../lib/forms/grants/equipment/equipment-grant-form-labels'
import { STARTING_EQUIPMENT_ITEM_TYPE_LABEL } from './class-character-creation-link-labels'
import {
  STARTING_EQUIPMENT_GROUP_DESCRIPTION,
  STARTING_EQUIPMENT_GROUP_LEGEND,
} from './class-starting-equipment-form-labels'
import { ProficiencyLinkedGrantRowCue } from '../../components/character-creation/proficiency-linked-grant-row-cue'
import {
  createStartingEquipmentItemShell,
  resolveStartingEquipmentRowPresentation,
} from './starting-equipment-row-presentation.lib'

/** Starting equipment validation messages (tier 3 form overrides). */
export const startingEquipmentValidationMessages = {
  wealthGrantRequired: defineMessage(
    'validation.startingEquipment.wealthGrantRequired',
    () => 'Packages with no items require a wealth grant.',
    () => 'Missing wealth grant',
  ),
}

export const STARTING_EQUIPMENT_ITEM_KINDS = EQUIPMENT_GRANT_ITEM_KINDS

export const STARTING_EQUIPMENT_OPTIONS_FIELD_NAME =
  'characterCreation.startingEquipment.options' as const

export const STARTING_EQUIPMENT_FIELD_NAME = 'characterCreation.startingEquipment' as const

const focusKindOptions = toOptions(
  SPELLCASTING_FOCUS_GEAR_KINDS,
  Object.fromEntries(
    SPELLCASTING_FOCUS_GEAR_KINDS.map((kind) => [kind, SPELLCASTING_GEAR_KIND_ENTRIES[kind].label]),
  ) as Record<(typeof SPELLCASTING_FOCUS_GEAR_KINDS)[number], string>,
)

const wealthGrantMoneyFormSchema = z.object({
  amount: z.coerce.number().int().min(0).default(0),
  currency: z.enum(['cp', 'sp', 'gp', 'pp']).default('gp'),
})

export const startingEquipmentModifierFormSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('spellcasting_focus'),
    spellcastingGearKind: spellcastingFocusGearKindSchema,
  }),
  z.object({
    kind: z.literal('armor_class'),
    bonus: z.coerce
      .number()
      .int()
      .refine((value) => value !== 0, { message: 'Bonus must be non-zero.' }),
  }),
])

export type StartingEquipmentModifierForm = z.infer<typeof startingEquipmentModifierFormSchema>

export const startingEquipmentGrantedItemFormSchema = grantedEquipmentItemFormSchema
  .extend({
    id: z.string().min(1),
    modifiers: z.array(startingEquipmentModifierFormSchema).optional(),
  })
  .superRefine((row, ctx) => {
    if (row.grantTargetSource === 'proficiency_choice' && (row.modifiers?.length ?? 0) > 0) {
      addCustomRefinementIssue(
        ctx,
        'Proficiency-linked starting equipment grants cannot carry modifiers.',
        ['modifiers'],
      )
    }
  })

export type StartingEquipmentProficiencyLinkValidationContext = {
  definedToolChoiceIds: ReadonlySet<string>
  eligibleProficiencyChoiceIds: ReadonlySet<string>
}

export function refineStartingEquipmentProficiencyLinkRow(
  row: z.infer<typeof grantedEquipmentItemFormSchema>,
  ctx: Pick<z.RefinementCtx, 'addIssue'>,
  validation?: StartingEquipmentProficiencyLinkValidationContext,
): void {
  if (row.grantTargetSource !== 'proficiency_choice' || !row.proficiencyChoiceId?.trim()) return
  if (!validation) return

  const choiceId = row.proficiencyChoiceId.trim()

  if (!validation.definedToolChoiceIds.has(choiceId)) {
    addCustomRefinementIssue(
      ctx,
      equipmentGrantValidationMessages.missingProficiencyChoice({ choiceId }),
      ['proficiencyChoiceId'],
    )
    return
  }

  if (!validation.eligibleProficiencyChoiceIds.has(choiceId)) {
    addCustomRefinementIssue(ctx, INELIGIBLE_PROFICIENCY_CHOICE_ERROR, ['proficiencyChoiceId'])
  }
}

export const startingEquipmentChoiceItemFormSchema = equipmentGrantChoiceItemFormSchema
  .safeExtend({
    id: z.string().min(1),
  })
  .superRefine((row, ctx) => {
    if (row.choose !== 1) {
      addCustomRefinementIssue(
        ctx,
        'Starting equipment choice entries must choose exactly one item.',
        ['choose'],
      )
    }
  })

export const startingEquipmentItemFormSchema = z.discriminatedUnion('itemKind', [
  startingEquipmentGrantedItemFormSchema,
  startingEquipmentChoiceItemFormSchema,
])

export type StartingEquipmentItemForm = z.infer<typeof startingEquipmentItemFormSchema>

export const startingEquipmentOptionFormSchema = z
  .object({
    id: z.string().min(1).optional(),
    label: z.string().min(1),
    description: z.string().optional(),
    wealth: wealthGrantMoneyFormSchema.optional(),
    items: z.array(startingEquipmentItemFormSchema),
    available: z.boolean().default(true),
  })
  .superRefine((row, ctx) => {
    if (!row.items.length && !wealthGrantMoneyFromForm(row.wealth)) {
      addCustomRefinementIssue(ctx, startingEquipmentValidationMessages.wealthGrantRequired(), [
        'wealth',
        'amount',
      ])
    }

    const seen = new Set<string>()
    for (const [index, item] of row.items.entries()) {
      if (!('id' in item) || !item.id) continue
      if (seen.has(item.id)) {
        addCustomRefinementIssue(ctx, 'Item ids must be unique within a package.', [
          'items',
          index,
          'id',
        ])
      }
      seen.add(item.id)
    }
  })

export type StartingEquipmentOptionForm = z.infer<typeof startingEquipmentOptionFormSchema>

export const startingEquipmentFormSchema = z.object({
  choose: z.literal(1).default(1),
  options: z.array(startingEquipmentOptionFormSchema).min(1),
})

/** Draft starting equipment form — packages may be incomplete while authoring. */
export const startingEquipmentDraftFormSchema = z.object({
  choose: z.literal(1).default(1),
  options: z.array(startingEquipmentOptionFormSchema).default([]),
})

export type StartingEquipmentForm = z.infer<typeof startingEquipmentFormSchema>
export type StartingEquipmentDraftForm = z.infer<typeof startingEquipmentDraftFormSchema>

export function startingEquipmentOptionTitle(
  row: Pick<StartingEquipmentOptionForm, 'id' | 'label'> | undefined,
): string {
  if (!row) return ''
  return choiceOptionTitle({ id: row.id ?? '', label: row.label })
}

/** Compact item count and baseline wealth for master-detail list and detail captions (`summary`). */
export function startingEquipmentOptionCompactSummary(
  row: StartingEquipmentOptionForm | undefined,
): string | undefined {
  if (!row) return undefined

  return formatStartingEquipmentOptionCompactSummary({
    itemCount: row.items?.length ?? 0,
    wealth: wealthGrantMoneyFromForm(row.wealth),
  })
}

/** Compact row detail for starting-equipment items (legacy helper name retained for callers). */
export function startingEquipmentItemTitle(
  row: StartingEquipmentItemForm | undefined,
  _index: number,
  equipmentReferences: Parameters<typeof resolveStartingEquipmentRowPresentation>[1],
  proficiencyChoiceOptions: FieldOption[] = [],
): string | undefined {
  return (
    resolveStartingEquipmentRowPresentation(row, equipmentReferences, proficiencyChoiceOptions)
      ?.detail ?? undefined
  )
}

function visibleForEquipmentGrantTarget(): FieldVisibility {
  return {
    dependsOn: ['itemKind', 'grantTargetSource'],
    visibleWhen: (watched) =>
      watched['itemKind'] === 'grant' &&
      (watched['grantTargetSource'] === 'equipment' || watched['grantTargetSource'] === undefined),
  }
}

export function startingEquipmentModifierFields(): FormItem[] {
  return [
    {
      kind: 'array',
      name: 'modifiers',
      heading: { label: 'Modifiers' },
      visibility: visibleForEquipmentGrantTarget(),
      addAction: { label: 'Add modifier' },
      appendDefaults: () => ({
        kind: 'spellcasting_focus',
        spellcastingGearKind: SPELLCASTING_FOCUS_GEAR_KINDS[0],
      }),
      item: {
        collapsible: true,
        header: {
          fallback: () => 'Modifier',
          primary: (values) => {
            const row = values as StartingEquipmentModifierForm | undefined
            if (row?.kind === 'spellcasting_focus') {
              return row.spellcastingGearKind
                ? getSpellcastingGearKindLabel(row.spellcastingGearKind)
                : undefined
            }
            if (row?.kind === 'armor_class' && row.bonus != null && !Number.isNaN(row.bonus)) {
              return `AC ${row.bonus >= 0 ? '+' : ''}${row.bonus}`
            }
            return undefined
          },
        },
      },
      fields: [
        {
          type: 'select',
          name: 'kind',
          label: 'Modifier kind',
          options: [{ value: 'spellcasting_focus', label: 'Spellcasting focus' }],
          required: true,
          defaultValue: 'spellcasting_focus',
        },
        {
          type: 'select',
          name: 'spellcastingGearKind',
          label: 'Focus kind',
          options: focusKindOptions,
          required: true,
          defaultValue: SPELLCASTING_FOCUS_GEAR_KINDS[0],
        },
      ],
    },
  ]
}

export function startingEquipmentSectionIntroFields(): FormItem[] {
  return [
    {
      kind: 'group',
      id: 'class-starting-equipment-heading',
      label: STARTING_EQUIPMENT_GROUP_LEGEND,
      heading: { label: STARTING_EQUIPMENT_GROUP_DESCRIPTION },
      fields: [],
    },
  ]
}

const startingEquipmentItemKindOptions = toOptions(
  EQUIPMENT_GRANT_ITEM_KINDS,
  STARTING_EQUIPMENT_GRANT_ITEM_KIND_LABELS,
)

const startingEquipmentGrantTargetSourceOptions = toOptions(
  ['equipment', 'proficiency_choice'] as const,
  STARTING_EQUIPMENT_GRANT_TARGET_SOURCE_LABELS,
)

export function createStartingEquipmentContributionId(): string {
  return crypto.randomUUID()
}

export function startingEquipmentItemFields(ctx: ContentFormCtx): FormItem[] {
  return equipmentGrantItemFields(ctx, {
    allowProficiencyChoiceTarget: true,
    lockChooseToOne: true,
    kindSelectLabel: STARTING_EQUIPMENT_ITEM_TYPE_LABEL,
    itemKindOptions: startingEquipmentItemKindOptions,
    grantTargetSourceOptions: startingEquipmentGrantTargetSourceOptions,
    extraFields: startingEquipmentModifierFields(),
    renderProficiencyLinkedGrantCue: () => createElement(ProficiencyLinkedGrantRowCue),
  })
}

export function startingEquipmentOptionItemFields(ctx: ContentFormCtx): FormItem[] {
  const equipmentReferences = buildGrantEquipmentReferencePresentationFromAuthoring({
    status: ctx.rulesetId ? ctx.equipmentCatalogStatus : 'pending',
    equipmentById: ctx.equipmentCatalogById,
    scope: equipmentReferenceScopeFromContentFormCtx(ctx) ?? {
      rulesetId: '',
      campaignId: '',
    },
  })
  const proficiencyChoiceOptions = ctx.options?.proficiencyChoiceTargets ?? []

  return [
    {
      type: 'text',
      name: 'label',
      label: 'Label',
      required: true,
    },
    {
      type: 'textarea',
      name: 'description',
      label: 'Description',
    },
    ...wealthGrantMoneyField('wealth'),
    {
      kind: 'array',
      name: 'items',
      heading: { label: 'Items' },
      addAction: { label: 'Add item' },
      appendDefaults: () => ({
        id: createStartingEquipmentContributionId(),
        itemKind: 'grant',
        grantTargetSource: 'equipment',
        quantity: 1,
      }),
      item: {
        variant: 'detailed',
        collapsible: true,
        header: {
          fallback: (index) => `Item ${index + 1}`,
          primary: (values) =>
            resolveStartingEquipmentRowPresentation(
              values as StartingEquipmentItemForm | undefined,
              equipmentReferences,
              proficiencyChoiceOptions,
            )?.heading,
          summary: (values) =>
            resolveStartingEquipmentRowPresentation(
              values as StartingEquipmentItemForm | undefined,
              equipmentReferences,
              proficiencyChoiceOptions,
            )?.description ?? '',
        },
        renderShell: createStartingEquipmentItemShell(
          equipmentReferences,
          proficiencyChoiceOptions,
        ),
      },
      fields: startingEquipmentItemFields(ctx),
    },
  ]
}
