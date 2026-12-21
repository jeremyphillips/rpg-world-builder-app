'use client'

import { Icon } from '../icon/icon'

import {
  inlineInactiveStatusVariants,
  type InlineInactiveStatusSize,
} from './inline-inactive-status.variants'

export type { InlineInactiveStatusSize } from './inline-inactive-status.variants'

export type InlineInactiveStatusProps = {
  label: string
  size?: InlineInactiveStatusSize
}

/** Circle-slash unavailable status inline with primary labels. */
export function InlineInactiveStatus({ label, size = 'sm' }: InlineInactiveStatusProps) {
  return (
    <span className={inlineInactiveStatusVariants({ size })}>
      <Icon name="circle-slash" size={size} />
      <span className="ui-status-label__text">{label}</span>
    </span>
  )
}
