import type { FieldSize } from './field-root.lib'

/** Presentation size on a field host — inherits to copy blocks via --field-present-* custom properties. */
export const FIELD_PRESENTATION_SIZE_ATTR = 'data-field-presentation-size' as const

export function fieldPresentationSizeProps(
  size: FieldSize,
): Record<typeof FIELD_PRESENTATION_SIZE_ATTR, FieldSize> {
  return { [FIELD_PRESENTATION_SIZE_ATTR]: size }
}
