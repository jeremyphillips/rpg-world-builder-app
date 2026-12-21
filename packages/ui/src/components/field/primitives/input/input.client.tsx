'use client'

import * as React from 'react'

import { cn } from '../../../../lib/utils'
import {
  fieldGroupedSegmentResetClasses,
  fieldGroupedSegmentStartClasses,
} from '../../anatomy/field-input-chrome.variants'
import {
  fieldControlVariants,
  type FieldControlVariantProps,
} from '../../anatomy/field-control.variants'
import { usePrimitiveControlSize } from '../../anatomy/field-primitive-control-size.client'

export interface InputProps
  extends Omit<React.ComponentProps<'input'>, 'size'>, Pick<FieldControlVariantProps, 'size'> {
  /** When true, styles for embedding inside a grouped control such as InputActionGroup. */
  grouped?: boolean
}

const inputGroupedClasses = cn(
  fieldGroupedSegmentResetClasses,
  fieldGroupedSegmentStartClasses,
  'w-full min-w-0',
)

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', size, grouped, ...props }, ref) => {
    const resolvedSize = usePrimitiveControlSize(size)
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          fieldControlVariants({ size: resolvedSize }),
          grouped && inputGroupedClasses,
          className,
        )}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

export { Input }
