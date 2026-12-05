import { AREA_GEOMETRY_SHAPES, AREA_GEOMETRY_SHAPE_ENTRIES } from '@rpg/contracts'
import type { FieldSeparator, FieldVisibility, FormHeadingScale, FormItem } from '@rpg/ui/form'
import { toOptions } from '@rpg/ui/form'
import { z } from 'zod'

import { areaGeometryDistanceField } from '../content-distance-form-fields'
import { SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS } from '../content-identity-form-fields'

export const AREA_GEOMETRY_FORM_NONE = 'none'

export const AREA_GEOMETRY_SHAPE_PLACEHOLDER = 'Choose a shape…'

const areaGeometryContractShapeOptions = toOptions(
  AREA_GEOMETRY_SHAPES,
  Object.fromEntries(
    AREA_GEOMETRY_SHAPES.map((shape) => [shape, AREA_GEOMETRY_SHAPE_ENTRIES[shape].label]),
  ) as Record<(typeof AREA_GEOMETRY_SHAPES)[number], string>,
)

export const areaGeometryShapeOptions = [
  { value: AREA_GEOMETRY_FORM_NONE, label: 'None' },
  ...areaGeometryContractShapeOptions,
]

export function resolveAreaGeometryShapeOptions(input?: {
  includeExplicitNoneOption?: boolean
}): { value: string; label: string }[] {
  if (input?.includeExplicitNoneOption === false) {
    return areaGeometryContractShapeOptions
  }
  return areaGeometryShapeOptions
}

const distanceValueSchema = z.object({
  value: z.coerce.number(),
  unit: z.literal('ft').optional(),
})

export const areaGeometryFormSchema = z.object({
  shape: z.string(),
  radius: distanceValueSchema.optional(),
  length: distanceValueSchema.optional(),
  width: distanceValueSchema.optional(),
  size: distanceValueSchema.optional(),
  height: distanceValueSchema.optional(),
  description: z.string().optional(),
})

export function visibleWhenAreaShape(
  prefix: string,
  shapes: readonly string[],
  extra?: FieldVisibility,
): FieldVisibility {
  const shapeVisibility: FieldVisibility = {
    dependsOn: [`${prefix}.shape`],
    visibleWhen: (values) => {
      const shape = values[`${prefix}.shape`]
      return typeof shape === 'string' && shapes.includes(shape)
    },
  }
  if (!extra) return shapeVisibility
  return {
    dependsOn: Array.from(new Set([...extra.dependsOn, ...shapeVisibility.dependsOn])),
    visibleWhen: (values) => extra.visibleWhen(values) && shapeVisibility.visibleWhen(values),
  }
}

export function areaGeometryFormFields(input: {
  fieldPrefix: string
  headingLabel: string
  legendVisibility?: 'visible' | 'srOnly'
  headingScale?: FormHeadingScale
  shapeHint: string
  visibility?: FieldVisibility
  /** When false, Shape uses contract vocabulary only (no explicit None row). Default true. */
  includeExplicitNoneOption?: boolean
  shapePlaceholder?: string
  /** Applies when `includeExplicitNoneOption` is false. Default true. */
  shapeRequired?: boolean
  /** Return shape/dimension fields without the outer group wrapper. Default false. */
  fieldsOnly?: boolean
  separator?: FieldSeparator
}): FormItem[] {
  const { fieldPrefix, headingLabel, legendVisibility, shapeHint, visibility } = input
  const includeExplicitNone = input.includeExplicitNoneOption !== false
  const shapeOptions = resolveAreaGeometryShapeOptions({
    includeExplicitNoneOption: input.includeExplicitNoneOption,
  })
  const whenShape = (shapes: readonly string[]) =>
    visibleWhenAreaShape(fieldPrefix, shapes, visibility)
  const innerFields: FormItem[] = [
    {
      kind: 'row',
      fields: [
        {
          type: 'select',
          name: `${fieldPrefix}.shape`,
          label: 'Shape',
          options: shapeOptions,
          hint: { text: shapeHint, position: 'below-control' },
          width: 'lg',
          ...(includeExplicitNone
            ? {}
            : {
                placeholder: input.shapePlaceholder ?? AREA_GEOMETRY_SHAPE_PLACEHOLDER,
                required: input.shapeRequired !== false,
              }),
        },
        areaGeometryDistanceField({
          name: `${fieldPrefix}.radius`,
          label: 'Radius',
          required: true,
          valueDigits: SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS,
          visibility: whenShape(['sphere', 'emanation', 'cylinder']),
        }),
        areaGeometryDistanceField({
          name: `${fieldPrefix}.length`,
          label: 'Length',
          required: true,
          valueDigits: SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS,
          visibility: whenShape(['cone', 'line']),
        }),
      ],
    },
    areaGeometryDistanceField({
      name: `${fieldPrefix}.height`,
      label: 'Height',
      required: true,
      valueDigits: SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS,
      visibility: whenShape(['cylinder']),
    }),
    areaGeometryDistanceField({
      name: `${fieldPrefix}.width`,
      label: 'Width',
      required: true,
      valueDigits: SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS,
      visibility: whenShape(['line']),
    }),
    areaGeometryDistanceField({
      name: `${fieldPrefix}.size`,
      label: 'Side length',
      required: true,
      valueDigits: SPELL_RANGE_DISTANCE_INLINE_COUNT_DIGITS,
      visibility: whenShape(['cube']),
    }),
    {
      type: 'text',
      name: `${fieldPrefix}.description`,
      label: 'Special area description',
      visibility: whenShape(['special']),
      required: true,
    },
  ]
  if (input.fieldsOnly) {
    if (visibility) {
      return [
        {
          kind: 'group',
          ...(legendVisibility === 'srOnly'
            ? { heading: { label: headingLabel, labelVisibility: 'srOnly' as const } }
            : {}),
          visibility,
          fields: innerFields,
        },
      ]
    }
    return innerFields
  }
  return [
    {
      kind: 'group',
      heading: { label: headingLabel, labelVisibility: legendVisibility ?? 'visible' },
      ...(input.headingScale ? { headingScale: input.headingScale } : {}),
      ...(visibility ? { visibility } : {}),
      ...(input.separator ? { separator: input.separator } : {}),
      fields: innerFields,
    },
  ]
}
