'use client'

import { cn } from '../../lib/utils'
import type { FieldSize } from './field-root.lib'
import { fieldSupportingTypographyVariants } from './field.variants'
import { optionalDisclosureInheritedSourceLeading } from './optional-disclosure-inherited.lib'

export type OptionalDisclosureInheritedLineProps = {
  id?: string
  leading: string
  value?: string
  /** Presentation scale — matches field label / supporting copy ladder. */
  size?: FieldSize
  /** Open source preview: append `:` when the label omits it. */
  formatSourceLeading?: boolean
}

/** Muted leading + emphasized value on one inline line (colon or middle-dot copy). */
export function OptionalDisclosureInheritedLine({
  id,
  leading,
  value,
  size = 'md',
  formatSourceLeading = false,
}: OptionalDisclosureInheritedLineProps) {
  const resolvedLeading = formatSourceLeading
    ? optionalDisclosureInheritedSourceLeading(leading)
    : leading

  const lineClass = fieldSupportingTypographyVariants({ size })

  if (!value) {
    return (
      <p id={id} className={cn(lineClass, 'text-muted-foreground')}>
        {resolvedLeading}
      </p>
    )
  }

  return (
    <p id={id} className={lineClass}>
      <span className="text-muted-foreground">{resolvedLeading} </span>
      <span className="text-foreground">{value}</span>
    </p>
  )
}
