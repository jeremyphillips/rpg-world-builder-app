'use client'

import { cn } from '../../../lib/utils'
import type { FieldSize } from './field-root.lib'
import { fieldPresentationSizeProps } from './field-presentation.lib'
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

  const lineClass = 'ui-field-summary'
  const presentationProps = fieldPresentationSizeProps(size)

  if (!value) {
    return (
      <p id={id} {...presentationProps} className={cn(lineClass, 'ui-field-summary--leading-only')}>
        {resolvedLeading}
      </p>
    )
  }

  return (
    <p id={id} {...presentationProps} className={lineClass}>
      <span className="ui-field-summary__leading">{resolvedLeading} </span>
      <span className="ui-field-summary__value">{value}</span>
    </p>
  )
}
