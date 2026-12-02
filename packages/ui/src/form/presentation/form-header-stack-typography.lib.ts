import type { FieldSizeToken } from '../../components/ui/field-sizing.variants'
import { cn } from '../../lib/utils'
import {
  fieldGroupLegendHeaderStackVariants,
  fieldGroupLegendVariants,
  fieldHintTypographyVariants,
  fieldLabelHintStackClasses,
  fieldLabelTypographyVariants,
  type FieldGroupLegendSize,
  type FieldRhythm,
  type FormHeadingScale,
} from '../../components/ui/field.variants'

export function resolveEffectiveFormHeaderScale(options: {
  namedGroupDepth: number
  headingScale?: FormHeadingScale
}): FormHeadingScale {
  if (options.headingScale === 'field') return 'field'
  if (options.headingScale === 'section') return 'section'
  if (options.headingScale === 'subsection') return 'subsection'
  return options.namedGroupDepth === 0 ? 'section' : 'subsection'
}

/** FieldGroup / legend hosts without named-group depth — uses structural legend size. */
export function resolveEffectiveFormHeaderScaleFromLegendSize(options: {
  legendSize: FieldGroupLegendSize
  headingScale?: FormHeadingScale
}): FormHeadingScale {
  if (options.headingScale === 'field') return 'field'
  if (options.headingScale === 'section') return 'section'
  if (options.headingScale === 'subsection') return 'subsection'
  return options.legendSize === 'section' ? 'section' : 'subsection'
}

function resolveStructuralLegendClass(
  scale: 'section' | 'subsection',
  rhythm: FieldRhythm,
): string {
  return fieldGroupLegendVariants({ size: scale, rhythm })
}

function resolveStructuralDescriptionClass(
  scale: 'section' | 'subsection',
  rhythm: FieldRhythm,
): string {
  if (scale === 'section') {
    return 'text-style-field-section-description'
  }
  return cn(
    'text-style-field-subsection-description',
    rhythm === 'compact' && 'text-style-field-subsection-description--compact',
  )
}

export function resolveFormHeaderStackTypography(options: {
  headingScale: FormHeadingScale
  rhythm?: FieldRhythm
  size?: FieldSizeToken
}): {
  labelClass: string
  hintClass: string
  labelHintStackClass: string
} {
  const rhythm = options.rhythm ?? 'comfortable'
  const size = options.size ?? 'md'

  if (options.headingScale === 'field') {
    return {
      labelClass: fieldLabelTypographyVariants({ size }),
      hintClass: fieldHintTypographyVariants({ size }),
      labelHintStackClass: fieldLabelHintStackClasses,
    }
  }

  return {
    labelClass: resolveStructuralLegendClass(options.headingScale, rhythm),
    hintClass: resolveStructuralDescriptionClass(options.headingScale, rhythm),
    labelHintStackClass: fieldGroupLegendHeaderStackVariants({ rhythm }),
  }
}
