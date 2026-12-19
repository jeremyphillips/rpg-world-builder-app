import { cva } from 'class-variance-authority'

export const INLINE_INACTIVE_STATUS_SIZES = ['xs', 'sm'] as const
export type InlineInactiveStatusSize = (typeof INLINE_INACTIVE_STATUS_SIZES)[number]

export const UI_STATUS_LABEL_SIZE_CLASSES = ['ui-status-label--xs', 'ui-status-label--sm'] as const

export const inlineInactiveStatusVariants = cva('ui-status-label ui-status-label--inactive', {
  variants: {
    size: {
      xs: 'ui-status-label--xs',
      sm: 'ui-status-label--sm',
    },
  },
  defaultVariants: {
    size: 'sm',
  },
})
