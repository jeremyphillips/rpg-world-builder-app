import {
  resolveClassAbilityScoreOrder,
  type AbilityScoreOrder,
  type CharacterClass,
  type CreateClassInput,
} from '@rpg/contracts'

import {
  contentFormFields,
  type ContentFormDef,
} from '../../lib/forms/registry/content-form-registry'
import { managedMediaFormDefFields } from '../../lib/forms/registry/managed-media-form-def.lib'
import { finalizeContentInput } from '../../lib/forms/registry/content-form-key-helpers'
import { nameField } from '../../lib/forms/fields/content-identity-form-fields'
import { classesQueryKey, useClasses, useClassesListResult } from '../hooks/use-classes'
import {
  buildClassTabs,
  classDraftFormSchema,
  classFormSchema,
  createClassDraftFormSchema,
  createClassFormSchema,
  maxLevelFromCtx,
  type ClassFormParsedValues,
  type ClassFormValues,
} from './class-form-fields'
import { buildClassSpellSelectionValueSyncs } from './class-spell-selection-form.lib'
import { buildClassSpellcastingValueSyncs } from './class-spellcasting-value-syncs'
import { weaponProficiencyModeFromGrantSet } from '@/lib/forms/grant-sets/weapon-proficiency-grant-mode.lib'

import {
  buildClassCreateInput,
  classCreateDefaultValues,
  proficienciesToFormValues,
  spellbookAcquisitionToFormValues,
  spellcastingToFormValues,
  spellSelectionChangePackageToFormValues,
  cantripChangePackageToFormValues,
  spellSelectionModelToFormValues,
} from './class-form-values'
import { featureToFormRow } from './class-feature-form-fields'
import {
  startingEquipmentEmptyFormValues,
  startingEquipmentToFormValues,
} from './character-creation/class-starting-equipment-form-values'
import { characterCreationProficienciesToFormValues } from './character-creation/class-character-creation-proficiencies-form-values'
import { ClassPreviewPlayerHost } from './class-preview-player-host'
import { buildClassPreviewIdentity, buildClassPreviewSections } from './class-preview-projection'
import {
  ClassPreviewResourcesProvider,
  type ClassPreviewResources,
} from './class-preview-resources'

function characterCreationToFormValues(
  entity: CharacterClass,
): ClassFormValues['characterCreation'] {
  const primaryAbilities = entity.primaryAbilities ?? []

  return {
    proficiencies: characterCreationProficienciesToFormValues(entity.characterCreation),
    abilityScoreOrder: entity.characterCreation?.abilityScoreOrder
      ? ([...entity.characterCreation.abilityScoreOrder] as AbilityScoreOrder)
      : resolveClassAbilityScoreOrder({ primaryAbilities }),
    startingEquipment: entity.characterCreation?.startingEquipment
      ? startingEquipmentToFormValues(entity.characterCreation.startingEquipment)
      : startingEquipmentEmptyFormValues(),
  }
}

const classFormDef: ContentFormDef<
  CharacterClass,
  ClassFormValues,
  CreateClassInput,
  ClassPreviewResources
> = {
  routeKey: 'classes',
  ...managedMediaFormDefFields('classes'),

  schema: classFormSchema,
  draftSchema: classDraftFormSchema,
  resolveSchema: (ctx, intent = 'publish') =>
    intent === 'draft'
      ? createClassDraftFormSchema(maxLevelFromCtx(ctx), ctx)
      : createClassFormSchema(maxLevelFromCtx(ctx), ctx),
  createDefaultValues: classCreateDefaultValues,
  nameField,

  buildTabs: buildClassTabs,
  buildFields: (ctx) => contentFormFields(classFormDef, ctx),
  valueSyncs: () => [
    ...buildClassSpellSelectionValueSyncs(),
    ...buildClassSpellcastingValueSyncs(),
  ],

  toFormValues: (entity) => ({
    name: entity.name,
    slug: entity.slug,
    description: entity.description,
    primaryAbilities: entity.primaryAbilities ?? [],
    hitDie: entity.hitDie === undefined ? '' : `${entity.hitDie}`,
    hasSpellcasting: entity.spellcasting !== undefined,
    grantsCantrips: entity.spellcasting?.progression?.cantrips !== undefined,
    spellSelectionModel: spellSelectionModelToFormValues(entity.spellcasting),
    spellSelectionChangePackage: spellSelectionChangePackageToFormValues(entity.spellcasting),
    cantripChangePackage: cantripChangePackageToFormValues(entity.spellcasting),
    ...(() => {
      const acquisition = spellbookAcquisitionToFormValues(entity.spellcasting)
      return {
        spellbookAcquisitionIrregular: acquisition.irregular,
        spellbookAcquisitionStarting: acquisition.starting,
        spellbookAcquisitionPerLevel: acquisition.perLevel,
        spellbookAcquisitionThroughLevel: acquisition.throughLevel,
        spellbookAcquisitionCurve: acquisition.curve,
      }
    })(),
    ...(() => {
      const weapons = entity.proficiencies?.weapons ?? { categories: [], items: [] }
      const weaponMode = weaponProficiencyModeFromGrantSet({
        categories: weapons.categories ?? [],
        items: weapons.items ?? [],
      })
      return {
        weaponProficiencyMode:
          weaponMode.kind === 'mixed' ? ('categories' as const) : weaponMode.mode,
        weaponProficiencyReconciliationPending: weaponMode.kind === 'mixed',
      }
    })(),
    armorProficiencyMode:
      entity.proficiencies && (entity.proficiencies.armor.items?.length ?? 0) > 0
        ? 'specific'
        : 'categories',
    spellcasting: spellcastingToFormValues(entity.spellcasting),
    proficiencies: entity.proficiencies
      ? proficienciesToFormValues(entity.proficiencies)
      : classCreateDefaultValues.proficiencies!,
    features: entity.features.map(featureToFormRow),
    characterCreation: characterCreationToFormValues(entity),
  }),

  toInput: (values, ctx, validationIntent = 'publish') =>
    finalizeContentInput(
      buildClassCreateInput(values as ClassFormParsedValues, ctx, validationIntent),
      ctx,
    ) as CreateClassInput,
  overlayParticipantId: 'classes',
  customization: {
    pathOwners: {
      name: 'basics',
      media: 'basics',
    },
  },
  normalizeOverlayBody: (values, ctx, validationIntent = 'publish') => {
    const { slug: _slug, ...body } = buildClassCreateInput(
      values as ClassFormParsedValues,
      ctx,
      validationIntent,
    ) as Record<string, unknown>
    return body
  },

  useListQuery: useClasses,
  useListQueryResult: useClassesListResult,
  queryKey: classesQueryKey,

  preview: {
    buildIdentity: buildClassPreviewIdentity,
    buildSections: buildClassPreviewSections,
    PreviewResources: ClassPreviewResourcesProvider,
    renderPlayerPreview: ClassPreviewPlayerHost,
  },
}

export { classFormDef, createClassFormSchema, createClassDraftFormSchema, classDraftFormSchema }
export type { ClassFormValues }
