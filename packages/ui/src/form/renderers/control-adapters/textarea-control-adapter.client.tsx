'use client'

import * as React from 'react'

import { Textarea } from '../../../components/ui/textarea.client'
import type { FieldSize } from '../../../components/ui/field.client'

export type TextareaControlAdapterProps = Omit<
  React.ComponentProps<typeof Textarea>,
  'id' | 'size' | 'ref'
> & {
  id: string
  controlSize?: FieldSize
  presentationSize?: FieldSize
  invalid?: boolean
  describedBy?: string
}

/**
 * Interactive textarea only — no `FormField` / `FieldLayout`.
 * Must not read optional disclosure or presence state.
 */
export const TextareaControlAdapter = React.forwardRef<
  HTMLTextAreaElement,
  TextareaControlAdapterProps
>(
  (
    { id, controlSize, presentationSize = 'md', invalid, describedBy, disabled, ...textareaProps },
    ref,
  ) => {
    return (
      <Textarea
        ref={ref}
        id={id}
        size={controlSize ?? presentationSize}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...textareaProps}
      />
    )
  },
)
TextareaControlAdapter.displayName = 'TextareaControlAdapter'
