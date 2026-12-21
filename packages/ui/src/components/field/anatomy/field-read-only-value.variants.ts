import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../../lib/utils'
import { fieldDigitWidthVariants } from './field-digit-metrics'
import type { FieldSizeToken } from './field-sizing.variants'

const fieldReadOnlySizeClasses = {
  xs: 'ui-field-read-only--xs',
  sm: 'ui-field-read-only--sm',
  md: 'ui-field-read-only--md',
  lg: 'ui-field-read-only--lg',
} as const satisfies Record<FieldSizeToken, string>

/** Read-only field value — matches select trigger height and type scale without affordances. */
export const fieldReadOnlyValueVariants = cva('ui-field-read-only', {
  variants: {
    size: fieldReadOnlySizeClasses,
  },
  defaultVariants: {
    size: 'md',
  },
})

export type FieldReadOnlyValueVariantProps = VariantProps<typeof fieldReadOnlyValueVariants>

export function fieldReadOnlyValueDigitWidthClass(
  size: NonNullable<FieldReadOnlyValueVariantProps['size']>,
  digits: keyof (typeof fieldDigitWidthVariants)['md'],
): string {
  return fieldDigitWidthVariants[size][digits]
}

export function fieldReadOnlyValueClassName({
  size = 'md',
  digits,
  className,
}: FieldReadOnlyValueVariantProps & {
  digits?: keyof (typeof fieldDigitWidthVariants)['md']
  className?: string
}): string {
  return cn(
    fieldReadOnlyValueVariants({ size }),
    digits != null ? fieldDigitWidthVariants[size ?? 'md'][digits] : undefined,
    className,
  )
}
