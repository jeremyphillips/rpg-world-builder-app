import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../../lib/utils'
import { borderStrength } from '../../border-strength/border-strength'
import { dialogPanelFill, dialogPanelGeometry } from '../panel/dialog-panel.variants'

/**
 * The dimming scrim behind a modal. Uses the `--overlay` design token (never a
 * hardcoded color) and the `tw-animate-css` `data-[state]` enter/exit fades.
 * Shared by the `Modal` and `ConfirmDialog` primitives so the backdrop stays
 * consistent.
 */
export const modalOverlayClasses =
  'fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0'

/**
 * Reserved block-size for `Modal.Content layout="stable" stableSize="default"`.
 * Single authoritative definition — do not duplicate in features or modal implementation.
 */
export const modalStableBlockSizeClasses = 'h-[min(85vh,40rem)]'

/**
 * Taller block-size for `Modal.Content layout="stable" stableSize="tall"`.
 * Paired with {@link modalStableTallMaxHeightClasses} to override the base cap.
 */
export const modalStableTallBlockSizeClasses = 'h-[min(90vh,48rem)]'

/** Compound override only — wins over the base `max-h-[85vh]` shell cap for tall stable modals. */
export const modalStableTallMaxHeightClasses = 'max-h-[90vh]'

/** Modal-owned footer dock placement; shared footer tokens own chrome only. */
export const modalFooterDockClasses = 'shrink-0'

/**
 * The centered modal panel. `size` caps the max-width; the panel itself is
 * height-capped (`max-h-[85vh]`) and clips its overflow so the scrollable region
 * lives in `Modal.Body`, keeping the header/footer pinned.
 *
 * `layout="stable"` reserves a fixed shell block-size via `stableSize` compounds;
 * scroll ownership stays on `Modal.Body` / `stableBody`.
 *
 * Surface is locked to `background` — no `surface` prop (do not add for API parity
 * with Sheet). Size values/maps stay modality-owned (`ModalSize` ≠ `SheetSize`).
 */
export const modalContentVariants = cva(
  cn(
    'ui-dialog-panel fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
    dialogPanelFill('background'),
    dialogPanelGeometry('frame'),
    borderStrength(),
  ),
  {
    variants: {
      size: {
        media:
          'max-w-7xl max-md:inset-0 max-md:left-0 max-md:top-0 max-md:h-dvh max-md:max-h-none max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none',
        sm: 'max-w-sm',
        md: 'max-w-lg',
        lg: 'max-w-2xl',
        xl: 'max-w-5xl max-md:inset-0 max-md:left-0 max-md:top-0 max-md:h-dvh max-md:max-h-none max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none',
      },
      layout: {
        content: '',
        stable: '',
      },
      stableSize: {
        default: '',
        tall: '',
      },
    },
    compoundVariants: [
      {
        layout: 'stable',
        stableSize: 'default',
        class: modalStableBlockSizeClasses,
      },
      {
        layout: 'stable',
        stableSize: 'tall',
        class: cn(modalStableTallBlockSizeClasses, modalStableTallMaxHeightClasses),
      },
    ],
    defaultVariants: {
      size: 'md',
      layout: 'content',
      stableSize: 'default',
    },
  },
)

export type ModalContentVariantProps = VariantProps<typeof modalContentVariants>
export type ModalSize = NonNullable<ModalContentVariantProps['size']>
export type ModalContentLayout = NonNullable<ModalContentVariantProps['layout']>
export type ModalStableSize = NonNullable<ModalContentVariantProps['stableSize']>
