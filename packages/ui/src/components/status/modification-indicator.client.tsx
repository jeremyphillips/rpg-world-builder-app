'use client'

import { contentStateIcon } from '../icon/content-state-icons.map'
import { Icon } from '../icon/icon'
import { cn } from '../../lib/utils'
import { SemanticText } from '../typography/semantic-text/semantic-text'
import { Text } from '../typography/text'

import { modificationIndicatorVariants } from './modification-indicator.variants'

/** Canonical SemanticText pairing for every modification affordance (see Storybook). */
export const MODIFICATION_INDICATOR_TONE = 'info' as const
export const MODIFICATION_INDICATOR_EMPHASIS = 'low' as const

export interface ModificationIndicatorProps {
  /** When set to zero or below, nothing renders. When omitted, label is uncounted `Modified`. */
  count?: number
  size?: 'sm' | 'md'
  className?: string
}

/** Campaign modification affordance — decorative file-pen; text carries meaning. */
export function ModificationIndicator({
  count,
  size = 'md',
  className,
}: ModificationIndicatorProps) {
  if (count !== undefined && count <= 0) {
    return null
  }

  const label = count === undefined ? 'Modified' : `${count} modified`
  const textVariant = size === 'sm' ? 'micro' : 'caption'
  // Explicit icon step — do not use `owner` (badge hosts publish their own --icon-size).
  const iconSize = size === 'sm' ? 'sm' : 'md'

  return (
    <span className={cn(modificationIndicatorVariants({ size }), className)}>
      <Icon name={contentStateIcon('modified')} size={iconSize} />
      <Text as="span" variant={textVariant}>
        <SemanticText tone={MODIFICATION_INDICATOR_TONE} emphasis={MODIFICATION_INDICATOR_EMPHASIS}>
          {label}
        </SemanticText>
      </Text>
    </span>
  )
}
