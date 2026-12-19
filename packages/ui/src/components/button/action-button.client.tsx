'use client'

import * as React from 'react'

import {
  ACTION_DETAILS_DEFAULT_ARIA_LABEL,
  ACTION_ICONS,
  type ActionIconVerb,
} from '../icon/action-icons.map'
import { Button, type ButtonProps } from './button.client'
import { Icon } from '../icon/icon'

export type ActionButtonProps = Omit<ButtonProps, 'children' | 'variant'> & {
  action: ActionIconVerb
  children?: React.ReactNode
  variant?: ButtonProps['variant']
}

/**
 * Button with a registry-backed leading action glyph. Does not infer destructive styling
 * from `action="remove"` — use remove wrappers or pass `variant` explicitly.
 */
export function ActionButton({
  action,
  children,
  className,
  variant = 'outline',
  size,
  'aria-label': ariaLabel,
  ...buttonProps
}: ActionButtonProps) {
  const hasLabel = children != null && children !== ''
  const resolvedAriaLabel = ariaLabel
    ? ariaLabel
    : !hasLabel && action === 'details'
      ? ACTION_DETAILS_DEFAULT_ARIA_LABEL
      : undefined

  return (
    <Button
      {...({
        type: 'button',
        variant,
        size,
        className,
        'aria-label': resolvedAriaLabel,
        ...buttonProps,
      } as ButtonProps)}
    >
      <Icon name={ACTION_ICONS[action]} size="owner" />
      {hasLabel ? children : null}
    </Button>
  )
}
