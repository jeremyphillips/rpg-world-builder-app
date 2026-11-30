import { z } from 'zod'
import { personalNameComponentSchema } from '@rpg/contracts/vocab'
import type { SpeciesCultureConfig } from '@rpg/contracts'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'

export const CULTURE_FIELD_PREFIX = 'culture'
export const CULTURE_USE_OVERRIDE_FIELD = 'culture.useOverride'
export const CULTURE_NAME_FIELD = 'culture.name'
export const CULTURE_ID_FIELD = 'culture.id'
export const CULTURE_NAMING_SUPPORTED_FIELD = 'culture.naming.supported'
export const CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD = 'culture.naming.personalNameComponents'

export const speciesCultureFormSchema = z
  .object({
    useOverride: z.boolean().optional(),
    id: z.string().optional(),
    name: z.string().optional(),
    naming: z.discriminatedUnion('supported', [
      z.object({ supported: z.literal(false) }).strict(),
      z.object({
        supported: z.literal(true),
        personalNameComponents: z.array(personalNameComponentSchema).optional(),
      }),
    ]),
  })
  .strict()

export type SpeciesCultureFormValues = z.infer<typeof speciesCultureFormSchema>

export function cultureToFormValues(culture?: SpeciesCultureConfig): SpeciesCultureFormValues {
  const useOverride = culture?.id !== undefined
  const naming =
    culture?.naming ??
    ({
      supported: false,
    } as const)

  return {
    useOverride,
    ...(culture?.id !== undefined ? { id: culture.id } : {}),
    ...(culture?.name !== undefined ? { name: culture.name } : {}),
    naming:
      naming.supported === true
        ? {
            supported: true as const,
            ...(naming.personalNameComponents && naming.personalNameComponents.length > 0
              ? { personalNameComponents: naming.personalNameComponents }
              : {}),
          }
        : { supported: false as const },
  }
}

export function cultureFormSchemaRefinement(
  values: { culture?: SpeciesCultureFormValues },
  ctx: Pick<ContentFormCtx, 'entityCatalogLayer'>,
  addIssue: (issue: { path: (string | number)[]; message: string }) => void,
): void {
  const culture = values.culture
  if (culture === undefined) return

  if (culture.useOverride === true && (culture.name === undefined || culture.name.trim() === '')) {
    addIssue({
      path: ['culture', 'name'],
      message: 'Culture name is required when using a custom culture tradition.',
    })
  }

  if (
    ctx.entityCatalogLayer !== 'system' &&
    culture.id !== undefined &&
    culture.name === undefined
  ) {
    addIssue({
      path: ['culture', 'name'],
      message: 'Culture name is required when a culture id override is present.',
    })
  }
}
