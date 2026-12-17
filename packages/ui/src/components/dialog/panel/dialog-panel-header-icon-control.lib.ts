import { cn } from '../../../lib/utils'
import { resolveCompactControlRecipeClasses } from '../../compact-control/compact-control.styles'
import {
  interactiveFocusVariants,
  interactivePointerClasses,
} from '../../interactive-focus/interactive-focus.variants'

/** Responsive glyph sizing for dialog panel header icon controls (18px → 20px from md). */
export const dialogPanelHeaderGlyphSizeClasses = 'size-dialog-panel-header-glyph' as const

/**
 * Shared chrome for header back and panel dismiss — `icon-default` hit target, embedded focus.
 */
export const dialogPanelHeaderIconControlClasses = cn(
  'inline-flex shrink-0 items-center justify-center rounded-sm p-0 text-muted-foreground hover:text-foreground',
  interactivePointerClasses,
  resolveCompactControlRecipeClasses('icon-default'),
  interactiveFocusVariants({ context: 'embedded' }),
)
