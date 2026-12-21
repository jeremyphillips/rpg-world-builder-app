import { cva } from 'class-variance-authority'

import { cn } from '../../../lib/utils'
import {
  resolveFieldGroupCaretSlotClass,
  resolveFieldGroupSizeClass,
} from '../groups/field-group.styles'
import { groupedEndLabelSegmentShellClasses } from '../primitives/select/select-compact-trigger.variants'
import type { FieldSize } from './field.client'

/** Grouped trigger segment — full height × caret column (select/combobox clear). */
export function fieldClearAffordanceGroupedClasses(size: FieldSize): string {
  return cn(
    'ui-field-clear',
    groupedEndLabelSegmentShellClasses(size),
    resolveFieldGroupSizeClass(size),
    resolveFieldGroupCaretSlotClass(),
    'relative z-[2] inline-flex shrink-0 items-center justify-center',
  )
}

/**
 * Inset clear inside a single-line field (SearchBar trailing slot).
 * Hit target: full control height × field-group caret column width.
 */
export const fieldClearAffordanceInsetVariants = cva('ui-field-clear ui-field-clear--inset', {
  variants: {
    size: {
      xs: cn(resolveFieldGroupSizeClass('xs'), resolveFieldGroupCaretSlotClass()),
      sm: cn(resolveFieldGroupSizeClass('sm'), resolveFieldGroupCaretSlotClass()),
      md: cn(resolveFieldGroupSizeClass('md'), resolveFieldGroupCaretSlotClass()),
      lg: cn(resolveFieldGroupSizeClass('lg'), resolveFieldGroupCaretSlotClass()),
    },
  },
  defaultVariants: {
    size: 'md',
  },
})
