'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'

import { cn } from '../../../lib/utils'
import {
  DialogCloseButton,
  DialogPanelHeader as ModalHeaderBase,
  dialogDismissHandlers,
} from '../panel/dialog-parts.client'
import { handleDialogOpenAutoFocus } from '../panel/dialog-focus.lib'
import { DialogPanelActionRow } from '../panel/dialog-panel-action-row.client'
import { DialogPanelBody } from '../panel/dialog-panel-body.client'
import {
  dialogContentFocusShellClasses,
  dialogPanelFooterClasses,
} from '../panel/dialog-panel.variants'
import {
  modalContentVariants,
  modalFooterDockClasses,
  modalOverlayClasses,
  type ModalContentLayout,
  type ModalSize,
  type ModalStableSize,
} from './modal.variants'

export type { ModalStableSize }
import { useDialogLayerPortalContainer } from '../../layer-portal/use-dialog-layer-portal-container.client'

const ModalRoot = DialogPrimitive.Root

const ModalTrigger = DialogPrimitive.Trigger

const ModalClose = DialogPrimitive.Close

const ModalOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay ref={ref} className={cn(modalOverlayClasses, className)} {...props} />
))
ModalOverlay.displayName = 'Modal.Overlay'

export interface ModalContentProps extends React.ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  /** Inline width preset (`max-w-*`). Orthogonal to {@link stableSize}. */
  size?: ModalSize
  /** `content` grows with children; `stable` reserves a fixed shell block-size. */
  layout?: ModalContentLayout
  /**
   * Stable shell block height (`default` | `tall`). Only applies when
   * `layout="stable"`; ignored for `layout="content"`. Orthogonal to {@link size}.
   */
  stableSize?: ModalStableSize
  /** Accessible name for the built-in close (X) button. */
  closeLabel?: string
  /** Dismiss when clicking the overlay/outside the panel (default `true`). */
  closeOnOutsideClick?: boolean
  /** Dismiss on the Escape key (default `true`). */
  closeOnEscape?: boolean
}

const ModalContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  ModalContentProps
>(
  (
    {
      className,
      children,
      size,
      layout,
      stableSize,
      closeLabel = 'Close',
      closeOnOutsideClick = true,
      closeOnEscape = true,
      onOpenAutoFocus,
      onInteractOutside,
      onEscapeKeyDown,
      ...props
    },
    forwardedRef,
  ) => {
    const { composedRef, portalProvider } = useDialogLayerPortalContainer(forwardedRef)

    return (
      <DialogPrimitive.Portal>
        <ModalOverlay />
        <DialogPrimitive.Content
          ref={composedRef}
          tabIndex={-1}
          className={cn(
            modalContentVariants({ size, layout, stableSize }),
            dialogContentFocusShellClasses,
            className,
          )}
          {...dialogDismissHandlers(
            closeOnOutsideClick,
            closeOnEscape,
            onInteractOutside,
            onEscapeKeyDown,
          )}
          onOpenAutoFocus={(event) => handleDialogOpenAutoFocus(event, onOpenAutoFocus)}
          {...props}
        >
          {portalProvider(
            <>
              {children}
              <DialogCloseButton closeLabel={closeLabel} />
            </>,
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    )
  },
)
ModalContent.displayName = 'Modal.Content'

export interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Required title — maps to `Dialog.Title` for the `aria-labelledby` wiring. */
  kicker?: React.ReactNode
  headline: React.ReactNode
  /** Optional supporting copy — maps to `Dialog.Description`. */
  description?: React.ReactNode
  /** Decorative leading icon slot — caller supplies {@link IconContainer} or similar. */
  leadIcon?: React.ReactNode
  /** Escape hatch — overrides the shared dialogTitle default from DialogPanelHeader. */
  headlineClassName?: string
  /** Right-aligned slot on the title row (e.g. primary action). */
  endSlot?: React.ReactNode
}

const ModalHeader = React.forwardRef<HTMLDivElement, ModalHeaderProps>(
  (
    {
      className,
      kicker,
      headline,
      description,
      leadIcon,
      headlineClassName,
      endSlot,
      children,
      ...props
    },
    ref,
  ) => (
    <ModalHeaderBase
      ref={ref}
      className={className}
      kicker={kicker}
      headline={headline}
      description={description}
      leadIcon={leadIcon}
      headlineClassName={headlineClassName}
      endSlot={endSlot}
      {...props}
    >
      {children}
    </ModalHeaderBase>
  ),
)
ModalHeader.displayName = 'Modal.Header'

export interface ModalBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * When true, the body participates in a flex column layout so header/footer stay
   * pinned while inner content (e.g. TabbedForm with stickyChrome) owns scrolling.
   */
  stableBody?: boolean
  /**
   * When true with `stableBody`, the shell omits horizontal inset so child section
   * scrollports or pinned chrome wrappers own `px-6` (`CreateModalShell`).
   */
  stableBodyClip?: boolean
}

const ModalBody = React.forwardRef<HTMLDivElement, ModalBodyProps>(
  ({ className, stableBody, stableBodyClip, ...props }, ref) => (
    <DialogPanelBody
      ref={ref}
      mode={stableBody ? (stableBodyClip ? 'stableClip' : 'stable') : 'scroll'}
      className={className}
      {...props}
    />
  ),
)
ModalBody.displayName = 'Modal.Body'

const ModalFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-modal-footer=""
      className={cn(dialogPanelFooterClasses, modalFooterDockClasses, className)}
      {...props}
    />
  ),
)
ModalFooter.displayName = 'Modal.Footer'

export type ModalFooterActionsProps = React.HTMLAttributes<HTMLDivElement>

/** Horizontal action row for {@link ModalFooter} — right-aligned button groups only. */
const ModalFooterActions = React.forwardRef<HTMLDivElement, ModalFooterActionsProps>(
  ({ className, ...props }, ref) => (
    <DialogPanelActionRow ref={ref} data-modal-footer-actions="" className={className} {...props} />
  ),
)
ModalFooterActions.displayName = 'Modal.FooterActions'

/**
 * Compound, accessible modal built on Radix Dialog (focus trap, scroll lock,
 * portal, Esc/overlay close baked in). On open, focus moves to the dialog
 * panel; opt a child in with `data-dialog-initial-focus` when immediate typing
 * is clearly intended.
 *
 * ```tsx
 * <Modal.Root open={open} onOpenChange={setOpen}>
 *   <Modal.Content size="sm">
 *     <Modal.Header headline="Delete?" description="This cannot be undone." />
 *     <Modal.Body>…</Modal.Body>
 *     <Modal.Footer>
 *       <Modal.FooterActions>…</Modal.FooterActions>
 *     </Modal.Footer>
 *   </Modal.Content>
 * </Modal.Root>
 * ```
 *
 * `Modal.Content` requires a `Modal.Header` headline so Radix can wire
 * `aria-labelledby`; for media/icon-only modals, wrap a visually hidden title
 * instead of omitting it.
 */
export const Modal = {
  Root: ModalRoot,
  Trigger: ModalTrigger,
  Content: ModalContent,
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
  FooterActions: ModalFooterActions,
  Close: ModalClose,
}
