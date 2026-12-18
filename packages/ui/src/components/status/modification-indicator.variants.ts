import { cva } from 'class-variance-authority'

export const UI_MODIFICATION_INDICATOR_SIZE_CLASSES = [
  'ui-modification-indicator--sm',
  'ui-modification-indicator--md',
] as const

export const modificationIndicatorVariants = cva('ui-modification-indicator', {
  variants: {
    size: {
      sm: 'ui-modification-indicator--sm',
      md: 'ui-modification-indicator--md',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})
