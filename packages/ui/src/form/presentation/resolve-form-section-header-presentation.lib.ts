import type { FieldSize } from '../../components/field/anatomy/field.client'
import type { FieldRhythm } from '../../components/field/anatomy/field.variants'
import { DEFAULT_FORM_DENSITY, resolveFormDensity, type FormDensity } from '../form-density'

export type ResolveFormSectionHeaderPresentationInput = {
  density?: FormDensity
  rhythm?: FieldRhythm
  size?: FieldSize
  inheritedDensity?: FormDensity
}

/** Resolves rhythm + control scale for {@link FormSectionHeader} — explicit overrides win, then density, then context. */
export function resolveFormSectionHeaderPresentation(
  options: ResolveFormSectionHeaderPresentationInput,
): { rhythm: FieldRhythm; size: FieldSize } {
  const inheritedFromContext =
    options.inheritedDensity !== undefined
      ? resolveFormDensity(options.inheritedDensity)
      : resolveFormDensity(DEFAULT_FORM_DENSITY)

  if (options.rhythm !== undefined || options.size !== undefined) {
    const paired =
      options.density !== undefined ? resolveFormDensity(options.density) : inheritedFromContext
    return {
      rhythm: options.rhythm ?? paired.rhythm,
      size: options.size ?? paired.size,
    }
  }
  if (options.density !== undefined) {
    return resolveFormDensity(options.density)
  }
  if (options.inheritedDensity !== undefined) {
    return resolveFormDensity(options.inheritedDensity)
  }
  return resolveFormDensity(DEFAULT_FORM_DENSITY)
}
