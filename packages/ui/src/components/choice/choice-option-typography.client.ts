'use client'

import { usePrimitiveControlSize } from '../field/anatomy/field-primitive-control-size.client'
import { fieldSizeToOptionTypographyScale, type CheckboxOptionScale } from './checkbox-option.lib'
import { choiceOptionLabelClassName } from './choice-option-typography.lib'

export function useChoiceOptionTypographyScale(
  explicitScale?: CheckboxOptionScale,
): CheckboxOptionScale {
  const primitiveSize = usePrimitiveControlSize()
  if (explicitScale) {
    return explicitScale
  }
  return fieldSizeToOptionTypographyScale(primitiveSize)
}

export function useChoiceOptionLabelClassName(
  explicitScale?: CheckboxOptionScale,
  className?: string,
): string {
  return choiceOptionLabelClassName(useChoiceOptionTypographyScale(explicitScale), className)
}
