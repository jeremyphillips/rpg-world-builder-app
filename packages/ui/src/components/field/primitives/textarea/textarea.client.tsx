'use client'

import * as React from 'react'

import { cn } from '../../../../lib/utils'
import { textareaVariants, type TextareaVariantProps } from '../../anatomy/field-control.variants'
import { usePrimitiveControlSize } from '../../anatomy/field-primitive-control-size.client'

export interface TextareaProps
  extends React.ComponentProps<'textarea'>, Pick<TextareaVariantProps, 'size'> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, size, ...props }, ref) => {
    const resolvedSize = usePrimitiveControlSize(size)
    return (
      <textarea
        ref={ref}
        className={cn(textareaVariants({ size: resolvedSize }), className)}
        {...props}
      />
    )
  },
)
Textarea.displayName = 'Textarea'

export { Textarea }
