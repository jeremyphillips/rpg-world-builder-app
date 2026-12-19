import { cn } from '../../lib/utils'
import { fieldGroupedSegmentEndClasses } from '../field/anatomy/field-input-chrome.variants'
import { interactiveFocusVariants } from '../interactive-focus/interactive-focus.variants'
import {
  BUTTON_DEFAULT_LABELED_SIZE,
  UI_BUTTON_BLOCK_CLASS,
  resolveButtonAppearanceClass,
  resolveButtonSizeClass,
  type ButtonIconSizeKey,
  type ButtonLabeledSizeKey,
} from './button.styles'

export type ButtonVariant =
  | 'primary'
  | 'destructive'
  | 'warning'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'text'
  | 'attached'

export type ButtonLabeledSize = ButtonLabeledSizeKey
export type ButtonIconSize = ButtonIconSizeKey
export type ButtonSize = ButtonLabeledSize | ButtonIconSize

function resolveEffectiveSize(size?: ButtonSize): ButtonSize {
  if (size != null) return size
  return BUTTON_DEFAULT_LABELED_SIZE
}

function resolveButtonSizeClasses({
  variant,
  size,
}: {
  variant: ButtonVariant
  size: ButtonSize
}): string {
  if (variant === 'attached') {
    return cn(resolveButtonSizeClass(size), fieldGroupedSegmentEndClasses)
  }

  return resolveButtonSizeClass(size)
}

/**
 * Button class variants. Kept in a non-client module so server components (e.g.
 * styling a Next.js `<Link>`) can call `buttonVariants()` without pulling in the
 * client boundary of `button.tsx`.
 */
export function buttonVariants({
  variant = 'primary',
  size,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
} = {}) {
  const effectiveSize = resolveEffectiveSize(size)

  return cn(
    UI_BUTTON_BLOCK_CLASS,
    'font-body-emphasis',
    interactiveFocusVariants({ context: 'standalone' }),
    resolveButtonAppearanceClass(variant),
    resolveButtonSizeClasses({ variant, size: effectiveSize }),
  )
}

export type ButtonVariantProps = {
  variant?: ButtonVariant
  size?: ButtonSize
}
