import { z } from 'zod'
import { createElement } from 'react'
import {
  ABILITY_ENTRIES,
  ABILITY_IDS,
  CLASS_SPELLCASTING_FOCUS_KINDS,
  CLASS_SPELLCASTING_FOCUS_KIND_ENTRIES,
  SPELLCASTING_GEAR_KINDS,
  SPELLCASTING_GEAR_KIND_ENTRIES,
  abilitySchema,
  classSpellcastingFocusKindSchema,
  classGainProgressionSchema,
  classSpellcastingProgressionDraftSchema,
  classSpellcastingProgressionSchema,
  spellRecommendationSchema,
  spellcastingGearKindSchema,
  getContentTypeSentenceForm,
  getSpellCollectionKindLabel,
} from '@rpg/contracts'
import {
  defineDependentField,
  toOptions,
  type FieldVisibility,
  type FormItem,
  type DependentConfig,
} from '@rpg/ui/form'

import { ClassSpellbookAcquisitionField } from '../components/class-spellbook-acquisition-field'
import { classSpellcastingFeatureSummaryDisplay } from './class-spellcasting-feature-summary-display.lib'
import { ClassSpellcastingProgressionField } from '../components/class-spellcasting-progression-field'
import { ClassSpellcastingRecommendationsField } from '../components/class-spellcasting-recommendations-field'
import { SPELLCASTING_RECOMMENDATIONS_SECTION_HINT } from './class-spellcasting-recommendations-field.lib'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import type { ClassFormValues } from './class-form-fields'
import { CLASS_SPELLCASTING_REMOVE_CONFIRM } from './class-spellcasting-confirm-copy'
import { isSpellcastingGrantingFeatureRow } from './class-spellcasting-lifecycle'
import { draftOptionalSelect } from '../../lib/forms/validation/draft-form-schema-helpers'
import {
  SPELL_CHANGE_PACKAGE_OPTIONS,
  SPELL_SELECTION_MODEL_OPTIONS,
} from './class-spell-selection-form.lib'

const abilityOptions = toOptions(
  ABILITY_IDS,
  Object.fromEntries(ABILITY_IDS.map((id) => [id, ABILITY_ENTRIES[id].label])) as Record<
    (typeof ABILITY_IDS)[number],
    string
  >,
)

const spellcastingGearKindOptions = toOptions(
  SPELLCASTING_GEAR_KINDS,
  Object.fromEntries(
    SPELLCASTING_GEAR_KINDS.map((kind) => [kind, SPELLCASTING_GEAR_KIND_ENTRIES[kind].label]),
  ) as Record<(typeof SPELLCASTING_GEAR_KINDS)[number], string>,
)

const spellcastingFocusKindOptions = toOptions(
  CLASS_SPELLCASTING_FOCUS_KINDS,
  Object.fromEntries(
    CLASS_SPELLCASTING_FOCUS_KINDS.map((kind) => [
      kind,
      CLASS_SPELLCASTING_FOCUS_KIND_ENTRIES[kind].label,
    ]),
  ) as Record<(typeof CLASS_SPELLCASTING_FOCUS_KINDS)[number], string>,
)

const spellSelectionModelOptions = toOptions(
  SPELL_SELECTION_MODEL_OPTIONS.map((option) => option.value),
  Object.fromEntries(
    SPELL_SELECTION_MODEL_OPTIONS.map((option) => [option.value, option.label]),
  ) as Record<(typeof SPELL_SELECTION_MODEL_OPTIONS)[number]['value'], string>,
)

const spellChangePackageOptions = toOptions(
  SPELL_CHANGE_PACKAGE_OPTIONS.map((option) => option.value),
  Object.fromEntries(
    SPELL_CHANGE_PACKAGE_OPTIONS.map((option) => [option.value, option.label]),
  ) as Record<(typeof SPELL_CHANGE_PACKAGE_OPTIONS)[number]['value'], string>,
)

export function createSpellcastingFormSchema(_maxLevel: number) {
  return z.object({
    slotProgressionId: z.string().min(1),
    progression: classSpellcastingProgressionSchema.optional(),
    ability: abilitySchema,
    requiredGear: z.array(spellcastingGearKindSchema).optional(),
    focusKinds: z.array(classSpellcastingFocusKindSchema).optional(),
    recommendedGear: z.array(spellcastingGearKindSchema).optional(),
    recommendations: z.array(spellRecommendationSchema).optional(),
  })
}

export function createSpellcastingDraftFormSchema(_maxLevel: number) {
  return z.object({
    slotProgressionId: draftOptionalSelect(z.string().min(1)),
    progression: classSpellcastingProgressionDraftSchema.optional(),
    ability: draftOptionalSelect(abilitySchema),
    requiredGear: z.array(spellcastingGearKindSchema).optional(),
    focusKinds: z.array(classSpellcastingFocusKindSchema).optional(),
    recommendedGear: z.array(spellcastingGearKindSchema).optional(),
    recommendations: z.array(spellRecommendationSchema).optional(),
  })
}

function visibleWhenSpellcasting(): FieldVisibility {
  return {
    dependsOn: ['hasSpellcasting'],
    visibleWhen: (watched) => watched['hasSpellcasting'] === true,
  }
}

function spellSelectionLearnedCollectionDependent(ctx: ContentFormCtx) {
  return defineDependentField({
    kind: 'dependent',
    controller: {
      type: 'select',
      name: 'spellSelectionModel',
      omitImplicitDefault: true,
      label: 'Spell selection',
      options: spellSelectionModelOptions,
      required: true,
      hint: 'How this class chooses level 1+ spells.',
    },
    dependents: {
      visibility: {
        dependsOn: ['spellSelectionModel'],
        visibleWhen: (watched) => watched['spellSelectionModel'] === 'prepareFromLearnedCollection',
      },
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          name: 'spellbookAcquisitionEditor',
          render: () => createElement(ClassSpellbookAcquisitionField, { formCtx: ctx }),
        },
      ],
    },
  })
}

function spellcastingSlotProgressionOptions(ctx: ContentFormCtx) {
  return ctx.options?.spellcastingSlotProgressions ?? []
}

export function spellcastingFields(ctx: ContentFormCtx): FormItem[] {
  const stack: DependentConfig = {
    kind: 'dependent',
    controller: {
      type: 'switch',
      name: 'hasSpellcasting',
      label: 'Has spellcasting',
    },
    confirmBeforeClear: {
      ...CLASS_SPELLCASTING_REMOVE_CONFIRM,
      shouldConfirm: (values) => {
        const features = values.features as ClassFormValues['features'] | undefined
        const hasGrantFeature = Array.isArray(features)
          ? features.some((row) => isSpellcastingGrantingFeatureRow(row))
          : false
        return Boolean(values.spellcasting) || hasGrantFeature
      },
    },
    dependents: {
      fields: [
        {
          ...classSpellcastingFeatureSummaryDisplay(),
          visibility: visibleWhenSpellcasting(),
        },
        {
          type: 'combobox',
          name: 'spellcasting.slotProgressionId',
          omitImplicitDefault: true,
          label: 'Slot progression',
          options: spellcastingSlotProgressionOptions(ctx),
          multiple: false,
          required: true,
          visibility: visibleWhenSpellcasting(),
          hint: 'Spell slot table (Full / Half / Pact / custom) for this class.',
        },
        {
          type: 'chips',
          name: 'spellcasting.ability',
          omitImplicitDefault: true,
          label: 'Spellcasting ability',
          options: abilityOptions,
          multiple: false,
          required: true,
          visibility: visibleWhenSpellcasting(),
        },
        {
          kind: 'group',
          label: getSpellCollectionKindLabel('cantrips'),
          visibility: visibleWhenSpellcasting(),
          fields: [
            {
              type: 'switch',
              name: 'grantsCantrips',
              label: 'Grants cantrips',
              hint: 'When enabled, the Spellcasting progression table includes a Cantrips column.',
            },
            {
              type: 'select',
              name: 'cantripChangePackage',
              omitImplicitDefault: true,
              label: 'Replace cantrips',
              options: spellChangePackageOptions,
              required: true,
              visibility: {
                dependsOn: ['grantsCantrips'],
                visibleWhen: (watched) => watched['grantsCantrips'] === true,
              },
              hint: 'When cantrip selections may change after character creation.',
            },
          ],
        },
        {
          kind: 'group',
          label: `Level 1+ ${getContentTypeSentenceForm('spells', 2)}`,
          visibility: visibleWhenSpellcasting(),
          fields: [
            spellSelectionLearnedCollectionDependent(ctx),
            {
              type: 'select',
              name: 'spellSelectionChangePackage',
              omitImplicitDefault: true,
              label: 'Change prepared spells',
              options: spellChangePackageOptions,
              required: true,
              hint: 'When selections may change after character creation.',
            },
          ],
        },
        {
          kind: 'slot',
          composition: 'content',
          name: 'spellcasting.progressionEditor',
          visibility: visibleWhenSpellcasting(),
          render: () => createElement(ClassSpellcastingProgressionField, { formCtx: ctx }),
        },
        {
          type: 'combobox',
          name: 'spellcasting.requiredGear',
          omitImplicitDefault: true,
          label: 'Required gear',
          options: spellcastingGearKindOptions,
          multiple: true,
          visibility: visibleWhenSpellcasting(),
          hint: 'Class-critical spellcasting items (e.g. Wizard spellbook).',
        },
        {
          type: 'combobox',
          name: 'spellcasting.focusKinds',
          omitImplicitDefault: true,
          label: 'Focus kinds',
          options: spellcastingFocusKindOptions,
          multiple: true,
          visibility: visibleWhenSpellcasting(),
          hint: 'Spellcasting foci this class can use.',
        },
        {
          type: 'combobox',
          name: 'spellcasting.recommendedGear',
          omitImplicitDefault: true,
          label: 'Recommended gear',
          options: spellcastingGearKindOptions,
          multiple: true,
          visibility: visibleWhenSpellcasting(),
          hint: 'Strong-tier spellcasting gear suggestions.',
        },
        {
          kind: 'group',
          heading: {
            label: 'Recommended starting spells',
            hint: SPELLCASTING_RECOMMENDATIONS_SECTION_HINT,
          },
          visibility: visibleWhenSpellcasting(),
          fields: [
            {
              kind: 'slot',
              composition: 'content',
              name: 'spellcastingRecommendationsEditor',
              boundNames: ['spellcasting.recommendations'],
              render: () => createElement(ClassSpellcastingRecommendationsField, { formCtx: ctx }),
            },
          ],
        },
      ],
    },
  }
  return [stack]
}

export { classGainProgressionSchema }
