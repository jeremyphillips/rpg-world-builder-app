import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'
import { type FieldSizeToken } from '../field/anatomy/field-sizing.variants'

/** Maps field size tokens to `ui-rich-text` size modifiers. */
export const richTextProseSizeClasses = {
  xs: 'ui-rich-text--sm',
  sm: 'ui-rich-text--sm',
  md: 'ui-rich-text--md',
  lg: '',
} as const satisfies Record<FieldSizeToken, string>

/** ProseMirror root classes — WYSIWYG aligns with `RichTextContent` at the same size. */
export function richTextEditorProseClasses(size: FieldSizeToken = 'md'): string {
  return cn(
    'ui-rich-text',
    richTextProseSizeClasses[size],
    'min-h-20 w-full px-3 py-2 focus:outline-none',
  )
}

export const richTextContentVariants = cva('ui-rich-text', {
  variants: {
    size: {
      base: '',
      sm: 'ui-rich-text--sm',
      md: 'ui-rich-text--md',
    },
    tone: {
      default: '',
      muted: 'ui-rich-text--muted',
    },
  },
  defaultVariants: {
    size: 'base',
    tone: 'default',
  },
})

export type RichTextContentVariantProps = VariantProps<typeof richTextContentVariants>
