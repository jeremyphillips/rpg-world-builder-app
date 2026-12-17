import { type CreateSubclassInput, type Subclass } from '@rpg/contracts'

import {
  envelopeSlugFields,
  finalizeContentInput,
} from '../../../lib/forms/registry/content-form-key-helpers'
import type { ContentFormInputCtx } from '../../../lib/forms/registry/content-form-registry'
import { featureToFormRow, subclassFeaturesFromFormValues } from '../class-feature-form-fields'
import {
  createSubclassFormSchema,
  type SubclassFormParsedValues,
  type SubclassFormRawValues,
  type SubclassFormValues,
} from './subclass-form-fields'

let cachedSubclassFormSchema: ReturnType<typeof createSubclassFormSchema> | undefined

function subclassFormSchema() {
  cachedSubclassFormSchema ??= createSubclassFormSchema()
  return cachedSubclassFormSchema
}

export function subclassCreateDefaultValues(defaultFeatureLevel?: number): SubclassFormRawValues {
  return {
    name: '',
    tagline: '',
    description: '',
    features: [],
    ...(defaultFeatureLevel !== undefined ? {} : {}),
  }
}

export const subclassFormDef = {
  get schema() {
    return subclassFormSchema()
  },

  toFormValues: (entity: Subclass): SubclassFormValues => ({
    name: entity.name,
    slug: entity.slug,
    tagline: entity.tagline ?? '',
    description: entity.description ?? '',
    features: entity.features.map(featureToFormRow),
  }),

  toInput: (
    values: SubclassFormParsedValues,
    classId: string,
    ctx?: ContentFormInputCtx<Subclass>,
  ): CreateSubclassInput =>
    finalizeContentInput(
      {
        ...envelopeSlugFields(values.name, ctx),
        classId,
        name: values.name,
        tagline: values.tagline || undefined,
        description: values.description || undefined,
        features: subclassFeaturesFromFormValues(values.features, ctx?.entity?.features),
      },
      ctx,
    ) as CreateSubclassInput,

  overlayParticipantId: 'subclasses' as const,

  normalizeOverlayBody: (
    values: SubclassFormParsedValues,
    classId: string,
    ctx?: ContentFormInputCtx<Subclass>,
  ) => {
    const input = finalizeContentInput(
      {
        ...envelopeSlugFields(values.name, ctx),
        classId,
        name: values.name,
        tagline: values.tagline || undefined,
        description: values.description || undefined,
        features: subclassFeaturesFromFormValues(values.features, ctx?.entity?.features),
      },
      ctx,
    ) as Record<string, unknown>
    const { slug: _slug, classId: _classId, ...body } = input
    return body
  },
}
