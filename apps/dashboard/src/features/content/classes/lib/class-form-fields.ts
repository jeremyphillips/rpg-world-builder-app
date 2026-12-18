import { z } from 'zod'
import { createElement } from 'react'
import {
  MAX_CHARACTER_LEVEL,
  abilitySchema,
  abilityScoreOrderSchema,
  addCustomRefinementIssue,
  classGainProgressionSchema,
  hitDieSchema,
  slugSchema,
  spellcastingSchema,
} from '@rpg/contracts'
import { type TabbedFormTab } from '@rpg/ui/form'

import {
  managedContentMediaFormFields,
  withManagedContentMediaFormSchema,
} from '../../lib/forms/fields/content-managed-media-form-schema.lib'
import { effectiveMaxFromCtx } from '../../lib/form-options/content-campaign-rules'
import { withContentFormTabIcon } from '../../lib/forms/registry/content-form-tab-icons'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { draftOptionalSelect } from '../../lib/forms/validation/draft-form-schema-helpers'
import {
  embeddedArrayResolverField,
  embeddedMasterDetailTabValidation,
} from '../../lib/forms/validation/tabbed-form-resolver-fields'
import { ClassFeaturesTab } from '../components/class-features-tab'
import { ClassCharacterCreationTab } from '../components/class-character-creation-tab'
import { ClassSubclassesTab } from '../components/class-subclasses-tab'
import { coreAttributesFields } from './class-basics-form-fields'
import {
  createFeatureRowDraftFormSchema,
  createFeatureRowFormSchema,
  type FeatureRowRawForm,
} from './class-feature-row-form-schema'
import {
  buildClassFeatureRowVariantTopology,
  classFeatureItemFields,
  classFeatureRowResolveFields,
} from './class-feature-form-fields'
import { ARMOR_PROFICIENCY_MODES, WEAPON_PROFICIENCY_MODES } from './class-form-constants'
import {
  proficienciesDraftFormSchema,
  proficienciesFields,
  proficienciesFormSchema,
  refineClassArmorProficiencies,
  refineClassWeaponProficiencies,
} from './class-proficiencies-form-fields'
import {
  createSpellcastingDraftFormSchema,
  createSpellcastingFormSchema,
  spellcastingFields,
} from './class-spellcasting-form-fields'
import { spellcastingFromFormValues } from './class-form-values'
import {
  startingEquipmentDraftFormSchema,
  startingEquipmentFormSchema,
} from './character-creation/class-starting-equipment-form-fields'
import { refineCharacterCreationSaveValidation } from './character-creation/class-character-creation-form-validation'
import {
  characterCreationProficienciesFormSchema,
  characterCreationSkillChoiceFields,
  characterCreationToolChoiceFields,
} from './character-creation/class-character-creation-proficiencies-form-fields'
import {
  STARTING_EQUIPMENT_OPTIONS_FIELD_NAME,
  startingEquipmentOptionItemFields,
} from './character-creation/class-starting-equipment-form-fields'

export function maxLevelFromCtx(ctx: ContentFormCtx): number {
  return effectiveMaxFromCtx(ctx)
}

export function createClassFormSchema(
  maxLevel: number = MAX_CHARACTER_LEVEL,
  formCtx?: Pick<ContentFormCtx, 'options' | 'entityId'>,
) {
  return z
    .object({
      ...managedContentMediaFormFields,
      name: z.string().min(1),
      slug: slugSchema.optional(),
      description: z.string().optional(),
      primaryAbilities: z.array(abilitySchema).min(1).max(2),
      hitDie: z.coerce.number().pipe(hitDieSchema),
      hasSpellcasting: z.boolean(),
      grantsCantrips: z.boolean(),
      spellSelectionModel: z
        .enum(['limitedRepertoire', 'prepareFromClassList', 'prepareFromLearnedCollection'])
        .optional(),
      spellSelectionChangePackage: z
        .enum(['levelUp:1', 'longRest:1', 'longRest:all', 'none'])
        .optional(),
      cantripChangePackage: z.enum(['levelUp:1', 'longRest:1', 'longRest:all', 'none']).optional(),
      spellbookAcquisitionStarting: z.coerce.number().int().min(0).optional(),
      spellbookAcquisitionPerLevel: z.coerce.number().int().min(0).optional(),
      spellbookAcquisitionThroughLevel: z.coerce.number().int().min(2).optional(),
      spellbookAcquisitionIrregular: z.boolean().optional(),
      spellbookAcquisitionCurve: classGainProgressionSchema.optional(),
      weaponProficiencyMode: z.enum(WEAPON_PROFICIENCY_MODES),
      weaponProficiencyReconciliationPending: z.boolean().default(false),
      armorProficiencyMode: z.enum(ARMOR_PROFICIENCY_MODES),
      spellcasting: createSpellcastingFormSchema(maxLevel).optional(),
      proficiencies: proficienciesFormSchema,
      features: z.array(createFeatureRowFormSchema(maxLevel)),
      characterCreation: z
        .object({
          startingEquipment: startingEquipmentFormSchema.optional(),
          proficiencies: characterCreationProficienciesFormSchema.optional(),
          abilityScoreOrder: abilityScoreOrderSchema.optional(),
        })
        .optional()
        .superRefine((characterCreation, ctx) => {
          refineCharacterCreationSaveValidation(characterCreation, ctx, formCtx)
        }),
    })
    .superRefine((values, ctx) => {
      refineClassArmorProficiencies(values, ctx)
      refineClassWeaponProficiencies(values, ctx)
      if (!values.hasSpellcasting) return

      const spellcasting = spellcastingFromFormValues(values)
      if (!spellcasting) return

      const parsed = spellcastingSchema.safeParse(spellcasting)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          addCustomRefinementIssue(ctx, issue.message, ['spellcasting', ...issue.path])
        }
      }

      if (
        values.spellSelectionModel === 'prepareFromLearnedCollection' &&
        !values.spellbookAcquisitionIrregular
      ) {
        if (values.spellbookAcquisitionStarting === undefined) {
          addCustomRefinementIssue(ctx, 'Starting spells is required.', [
            'spellbookAcquisitionStarting',
          ])
        }
        if (values.spellbookAcquisitionPerLevel === undefined) {
          addCustomRefinementIssue(ctx, 'Spells gained each later level is required.', [
            'spellbookAcquisitionPerLevel',
          ])
        }
        if (values.spellbookAcquisitionThroughLevel === undefined) {
          addCustomRefinementIssue(ctx, 'Through level is required.', [
            'spellbookAcquisitionThroughLevel',
          ])
        }
      }
    })
}

export function createClassDraftFormSchema(
  maxLevel: number = MAX_CHARACTER_LEVEL,
  _formCtx?: Pick<ContentFormCtx, 'options' | 'entityId'>,
) {
  return withManagedContentMediaFormSchema(
    z.object({
      name: z.string(),
      slug: slugSchema.optional(),
      description: z.string().optional(),
      primaryAbilities: z.array(abilitySchema).max(2).default([]),
      hitDie: draftOptionalSelect(z.coerce.number().pipe(hitDieSchema)),
      hasSpellcasting: z.boolean(),
      grantsCantrips: z.boolean(),
      spellSelectionModel: z
        .enum(['limitedRepertoire', 'prepareFromClassList', 'prepareFromLearnedCollection'])
        .optional(),
      spellSelectionChangePackage: z
        .enum(['levelUp:1', 'longRest:1', 'longRest:all', 'none'])
        .optional(),
      cantripChangePackage: z.enum(['levelUp:1', 'longRest:1', 'longRest:all', 'none']).optional(),
      spellbookAcquisitionStarting: z.coerce.number().int().min(0).optional(),
      spellbookAcquisitionPerLevel: z.coerce.number().int().min(0).optional(),
      spellbookAcquisitionThroughLevel: z.coerce.number().int().min(2).optional(),
      spellbookAcquisitionIrregular: z.boolean().optional(),
      spellbookAcquisitionCurve: classGainProgressionSchema.optional(),
      weaponProficiencyMode: z.enum(WEAPON_PROFICIENCY_MODES),
      weaponProficiencyReconciliationPending: z.boolean().default(false),
      armorProficiencyMode: z.enum(ARMOR_PROFICIENCY_MODES),
      spellcasting: createSpellcastingDraftFormSchema(maxLevel).optional(),
      proficiencies: proficienciesDraftFormSchema,
      features: z.array(createFeatureRowDraftFormSchema(maxLevel)).default([]),
      characterCreation: z
        .object({
          startingEquipment: startingEquipmentDraftFormSchema.optional(),
          proficiencies: characterCreationProficienciesFormSchema.optional(),
          abilityScoreOrder: abilityScoreOrderSchema.optional(),
        })
        .optional(),
    }),
  )
}

export const classFormSchema = createClassFormSchema()
export const classDraftFormSchema = createClassDraftFormSchema()

export type ClassFormParsedValues = z.output<typeof classFormSchema>
/** Raw React Hook Form document — feature row levels are select strings. */
export type ClassFormRawValues = Omit<ClassFormParsedValues, 'features' | 'hitDie'> & {
  features: FeatureRowRawForm[]
  hitDie: ClassFormParsedValues['hitDie'] | `${ClassFormParsedValues['hitDie']}` | ''
}
export type ClassFormValues = ClassFormRawValues

export function buildClassTabs(ctx: ContentFormCtx): TabbedFormTab[] {
  return [
    {
      id: 'basics',
      label: 'Basics',
      fields: coreAttributesFields(ctx),
      errorPaths: ['hitDie', 'primaryAbilities', 'description'],
    },
    {
      id: 'proficiencies',
      label: 'Proficiencies',
      fields: proficienciesFields(ctx),
      errorPaths: [
        'proficiencies',
        'weaponProficiencyMode',
        'armorProficiencyMode',
        'weaponProficiencyReconciliationPending',
      ],
    },
    {
      id: 'spellcasting',
      label: 'Spellcasting',
      fields: spellcastingFields(ctx),
      errorPaths: [
        'hasSpellcasting',
        'grantsCantrips',
        'spellSelectionModel',
        'spellSelectionChangePackage',
        'cantripChangePackage',
        'spellbookAcquisitionStarting',
        'spellbookAcquisitionPerLevel',
        'spellbookAcquisitionThroughLevel',
        'spellbookAcquisitionIrregular',
        'spellbookAcquisitionCurve',
        'spellcasting',
        'spellcasting.progression',
      ],
    },
    {
      id: 'features',
      label: 'Features',
      fields: [],
      ...embeddedMasterDetailTabValidation({
        path: 'features',
        itemLabel: 'Features',
        resolveItemFields: classFeatureRowResolveFields(ctx),
        fields: classFeatureItemFields(ctx),
        rowVariantTopology: buildClassFeatureRowVariantTopology(ctx),
      }),
      header: createElement(ClassFeaturesTab, { formCtx: ctx }),
    },
    {
      id: 'subclasses',
      label: 'Subclasses',
      fields: [],
      skipHeaderOnlyValidationWiring: true,
      header: createElement(ClassSubclassesTab, {
        campaignId: ctx.campaignId,
        classId: ctx.entityId,
        mode: ctx.mode,
        formCtx: ctx,
      }),
    },
    {
      id: 'characterCreation',
      label: 'Character creation',
      fields: [],
      errorPaths: ['characterCreation'],
      resolverFields: [
        embeddedArrayResolverField(
          STARTING_EQUIPMENT_OPTIONS_FIELD_NAME,
          'Starting equipment packages',
          {
            itemFields: startingEquipmentOptionItemFields(ctx),
          },
        ),
        ...characterCreationSkillChoiceFields(ctx),
        ...characterCreationToolChoiceFields(ctx),
      ],
      header: createElement(ClassCharacterCreationTab, { formCtx: ctx }),
    },
  ].map(withContentFormTabIcon)
}
