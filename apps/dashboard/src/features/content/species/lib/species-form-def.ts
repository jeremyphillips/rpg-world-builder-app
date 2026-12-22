import { buildSaveSelectionModeValueSync } from '../../lib/forms/mechanics/save-authoring/save-selection-mode-form-sync'
import { type CreateSpeciesInput, type Species } from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'

import { allowedCharacterCreatureTypesFromCtx } from './creature-type-field-options'
import {
  movementRowsIncludeFly,
  type MovementRowDraftFormValues,
} from '../../lib/forms/fields/content-movement-form-fields'
import {
  contentFormFields,
  type ContentFormDef,
} from '../../lib/forms/registry/content-form-registry'
import { managedMediaFormDefFields } from '../../lib/forms/registry/managed-media-form-def.lib'
import { nameField } from '../../lib/forms/fields/content-identity-form-fields'
import { finalizeContentInput } from '../../lib/forms/registry/content-form-key-helpers'
import { useSpecies, useSpeciesListResult, speciesQueryKey } from '../hooks/use-species'
import {
  buildSpeciesTabs,
  createSpeciesDraftFormSchema,
  createSpeciesFormSchema,
  speciesDraftFormSchema,
  speciesFormSchema,
  type SpeciesFormValues,
} from './species-form-fields'
import {
  buildSpeciesCreateInput,
  speciesCreateDefaultValues,
  speciesToFormValues,
} from './species-form-values'
import {
  buildSpeciesPreviewIdentity,
  buildSpeciesPreviewSections,
} from './species-preview-projection'
import { SpeciesPreviewPlayerHost } from './species-preview-player-host'

function buildSpeciesFormValueSyncs(): FormValueSync[] {
  return [
    buildSaveSelectionModeValueSync('traits', 'creature-trait'),
    {
      dependsOn: ['movement'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('movement')) return undefined
        const movement = values.movement as MovementRowDraftFormValues[] | undefined
        if (!movementRowsIncludeFly(movement) && values.hover !== undefined) {
          return { hover: undefined }
        }
        return undefined
      },
    },
  ]
}

const speciesFormDef: ContentFormDef<Species, SpeciesFormValues, CreateSpeciesInput> & {
  routeKey: 'species'
} = {
  routeKey: 'species',
  ...managedMediaFormDefFields('species'),

  schema: speciesFormSchema,
  draftSchema: speciesDraftFormSchema,
  resolveSchema: (ctx, intent = 'publish') =>
    intent === 'draft'
      ? createSpeciesDraftFormSchema(ctx)
      : createSpeciesFormSchema(
          allowedCharacterCreatureTypesFromCtx(ctx),
          ctx.creatureTypeVocabulary?.activeIds,
          ctx,
        ),
  createDefaultValues: speciesCreateDefaultValues,
  nameField,

  buildTabs: buildSpeciesTabs,
  buildFields: (ctx) => contentFormFields(speciesFormDef, ctx),
  valueSyncs: buildSpeciesFormValueSyncs,

  toFormValues: speciesToFormValues,
  enrichEditLayoutCtx: (ctx, entity) => ({
    ...ctx,
    creatureSizesSeedIds: entity.sizes,
  }),

  toInput: (values, ctx, validationIntent = 'publish') =>
    finalizeContentInput(
      buildSpeciesCreateInput(values, ctx, validationIntent),
      ctx,
    ) as CreateSpeciesInput,
  overlayParticipantId: 'species',
  customization: {
    pathOwners: {
      name: 'basics',
      media: 'basics',
    },
  },
  normalizeOverlayBody: (values, ctx, validationIntent = 'publish') => {
    const { slug: _slug, ...body } = buildSpeciesCreateInput(
      values,
      ctx,
      validationIntent,
    ) as Record<string, unknown>
    return body
  },

  useListQuery: useSpecies,
  useListQueryResult: useSpeciesListResult,
  queryKey: speciesQueryKey,

  preview: {
    buildIdentity: buildSpeciesPreviewIdentity,
    buildSections: buildSpeciesPreviewSections,
    renderPlayerPreview: SpeciesPreviewPlayerHost,
  },
}

export {
  speciesFormDef,
  createSpeciesFormSchema,
  createSpeciesDraftFormSchema,
  speciesDraftFormSchema,
}
export type { SpeciesFormValues }
