import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '../../../lib/utils'
import type { FieldSize } from './field.client'
import {
  fieldControlRegionClasses,
  fieldHeadingRegionVariants,
  fieldMessageRegionVariants,
} from './field.variants'

export interface FieldAnatomyRegionProps extends HTMLAttributes<HTMLDivElement> {
  size?: FieldSize
  children?: ReactNode
}

/**
 * Heading region of the flat three-region field anatomy.
 * Omitted in column layout when empty; row subgrid participants keep an empty track.
 */
export function FieldLabelRegion({ className, children, ...props }: FieldAnatomyRegionProps) {
  return (
    <div
      data-field-label-region=""
      className={cn(fieldHeadingRegionVariants(), className)}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * Control region of the flat three-region field anatomy.
 * Hosts the control band (and inline toggle rows).
 */
export function FieldControlRegion({
  className,
  children,
  ...props
}: Omit<FieldAnatomyRegionProps, 'size'>) {
  return (
    <div
      data-field-control-region=""
      className={cn(fieldControlRegionClasses, className)}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * Message region of the flat three-region field anatomy.
 * Hosts derived meta, below-control hints, and validation errors.
 */
export function FieldMessageRegion({
  className,
  children,
  controlLeadingEdge,
  ...props
}: FieldAnatomyRegionProps & { controlLeadingEdge?: boolean }) {
  return (
    <div
      data-field-message-region=""
      className={cn(fieldMessageRegionVariants({ controlLeadingEdge }), className)}
      {...props}
    >
      {children}
    </div>
  )
}
