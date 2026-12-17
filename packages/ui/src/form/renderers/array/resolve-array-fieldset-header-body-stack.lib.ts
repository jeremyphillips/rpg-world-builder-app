import { fieldAnatomyStackVariants } from '../../../components/field/anatomy/field.variants'
import type { FieldSizeToken } from '../../../components/field/anatomy/field-sizing.variants'

/** Fieldset stack gap when a visible header cluster renders above the array list. */
export function resolveArrayFieldsetHeaderBodyStackClassName(
  showSectionHeader: boolean,
  size: FieldSizeToken,
): string | undefined {
  return showSectionHeader ? fieldAnatomyStackVariants({ size }) : undefined
}
