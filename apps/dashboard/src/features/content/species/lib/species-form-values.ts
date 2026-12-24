import {
  createSpeciesDraftInputSchema,
  createSpeciesInputSchema,
  type ContentValidationIntent,
  type CreateSpeciesInput,
  type Species,
  type SpeciesCultureConfig,
} from '@rpg/contracts'

import {
  deriveSlugForCreate,
  finalizeContentInput,
  slugForInputParse,
} from '../../lib/forms/registry/content-form-key-helpers'
import type { ContentFormInputCtx } from '../../lib/forms/registry/content-form-registry'
import { cultureToFormValues } from './species-culture-form-schema'
import { cultureFromFormValues } from './species-culture-form-values'
import { heritageFromFormValues, heritageToFormRow } from './species-heritage-form-values'
import {
  movementRecordToRows,
  movementRowsToRecord,
  movementRowsToRecordForPreview,
} from './species-movement-form-fields'
import {
  characterCreationFromFormValues,
  characterCreationToFormValues,
} from './species-rules-form-values'
import type { SpeciesFormValues } from './species-form-fields'
import { traitToFormRow, traitsFromFormValues } from './species-trait-form-values'

export const speciesCreateDefaultValues: Partial<SpeciesFormValues> = {
  creatureType: 'humanoid',
  sizes: ['medium'],
  movement: [{ mode: 'walk', feet: 30 }],
  languageAffinities: [],
  traits: [],
  culture: cultureToFormValues(),
}

export function speciesToFormValues(entity: Species): SpeciesFormValues {
  return {
    name: entity.name,
    slug: entity.slug,
    description: entity.description,
    creatureType: entity.creatureType,
    sizes: entity.sizes,
    movement: movementRecordToRows(entity.movement),
    hover: entity.hover,
    languageAffinities: entity.languageAffinities ?? [],
    traits: entity.traits.map(traitToFormRow),
    heritage: entity.heritage ? heritageToFormRow(entity.heritage) : undefined,
    characterCreation: characterCreationToFormValues(entity.characterCreation),
    culture: cultureToFormValues(entity.culture),
  }
}

function optionalLanguageAffinities(
  languageAffinities: SpeciesFormValues['languageAffinities'],
): Pick<CreateSpeciesInput, 'languageAffinities'> | undefined {
  if (languageAffinities === undefined || languageAffinities.length === 0) {
    return undefined
  }

  return { languageAffinities }
}

function optionalCulture(
  culture: SpeciesCultureConfig | undefined,
): Pick<CreateSpeciesInput, 'culture'> | undefined {
  return culture === undefined ? undefined : { culture }
}

function cultureForInput(
  values: SpeciesFormValues,
  ctx: ContentFormInputCtx<Species> | undefined,
): SpeciesCultureConfig | undefined {
  const slug = ctx?.entity?.slug ?? deriveSlugForCreate(values.name)
  return cultureFromFormValues(values.culture, {
    slug,
    existingCultureId: ctx?.entity?.culture?.id,
    entityCatalogLayer: ctx?.entity?.catalogLayer ?? 'homebrew',
  })
}

function speciesWirePayload(
  values: SpeciesFormValues,
  ctx: ContentFormInputCtx<Species> | undefined,
  validationIntent: ContentValidationIntent,
) {
  const characterCreation = characterCreationFromFormValues(values.characterCreation)
  const culture = cultureForInput(values, ctx)
  const heritage = heritageFromFormValues(values.heritage, ctx?.entity?.heritage)

  const movement =
    validationIntent === 'draft'
      ? movementRowsToRecordForPreview(values.movement)
      : movementRowsToRecord(values.movement)
  const hasFly = typeof movement.fly === 'number'

  return {
    slug: slugForInputParse(values.name, ctx),
    name: values.name,
    description: values.description || undefined,
    creatureType: values.creatureType,
    sizes: values.sizes,
    movement,
    ...(hasFly && values.hover !== undefined ? { hover: values.hover } : {}),
    ...optionalLanguageAffinities(values.languageAffinities),
    ...optionalCulture(culture),
    traits: traitsFromFormValues(values.traits, ctx?.entity?.traits, validationIntent),
    ...(heritage ? { heritage } : {}),
    ...(characterCreation ? { characterCreation } : {}),
  }
}

export function buildSpeciesCreateInput(
  values: SpeciesFormValues,
  ctx?: ContentFormInputCtx<Species>,
  validationIntent: ContentValidationIntent = 'publish',
): CreateSpeciesInput {
  const schema =
    validationIntent === 'draft' ? createSpeciesDraftInputSchema : createSpeciesInputSchema
  const input = schema.parse(speciesWirePayload(values, ctx, validationIntent))
  return finalizeContentInput(input, ctx) as CreateSpeciesInput
}
