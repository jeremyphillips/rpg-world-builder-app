import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'
import { type FieldSizeToken } from '../field/anatomy/field-sizing.variants'

/** Block class for rich-text read and edit surfaces. */
export const UI_RICH_TEXT_CLASS = 'ui-rich-text'

/** @deprecated Use `UI_RICH_TEXT_CLASS`. */
export const richTextProseBase = UI_RICH_TEXT_CLASS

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
    UI_RICH_TEXT_CLASS,
    richTextProseSizeClasses[size],
    'min-h-20 w-full px-3 py-2 focus:outline-none',
  )
}

export const richTextContentVariants = cva(UI_RICH_TEXT_CLASS, {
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
