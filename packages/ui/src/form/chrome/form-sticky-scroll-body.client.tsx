'use client'

import type { ReactNode } from 'react'

import { ScrollBoundaryRegion } from '../../components/scroll-region/scroll-boundary-region.client'
import { cn } from '../../lib/utils'
import {
  formStickyScrollBodyClipClasses,
  formStickyScrollBodyScrollViewportClasses,
  formStickyScrollBodyUnboundedClasses,
} from './form-chrome.variants'
import { FormScrollBodyTopInset } from './form-viewport-scroll-top-inset.client'

export type FormStickyScrollBodyProps = {
  children: ReactNode
  scrollBodyClassName?: string
  /** Overrides merged onto the bounded scroll viewport (after default scroller tokens). */
  scrollViewportClassName?: string
  className?: string
  /**
   * Viewport-bound docked-footer column — overflow-hidden clip + inner scroller so
   * sticky panels cannot paint into the footer. Page-scroll routes keep this false.
   */
  boundedScroll?: boolean
}

/**
 * Docked-footer scroll slot. Viewport-bound forms use clip + scroller; document-scroll
 * forms use a single growing scroller so fields are not collapsed by `overflow-hidden`.
 */
export function FormStickyScrollBody({
  children,
  scrollBodyClassName,
  scrollViewportClassName,
  className,
  boundedScroll = false,
}: FormStickyScrollBodyProps) {
  const inset = scrollBodyClassName ? (
    <FormScrollBodyTopInset className={scrollBodyClassName} />
  ) : null

  if (!boundedScroll) {
    if (!inset && !className) {
      return children
    }

    return (
      <div className={cn(formStickyScrollBodyUnboundedClasses, className)}>
        {inset}
        {children}
      </div>
    )
  }

  return (
    <div className={cn(formStickyScrollBodyClipClasses, className)}>
      <ScrollBoundaryRegion
        className="h-full min-h-0 flex-1 flex-col"
        viewportClassName={cn(formStickyScrollBodyScrollViewportClasses, scrollViewportClassName)}
      >
        {inset}
        {children}
      </ScrollBoundaryRegion>
    </div>
  )
}
