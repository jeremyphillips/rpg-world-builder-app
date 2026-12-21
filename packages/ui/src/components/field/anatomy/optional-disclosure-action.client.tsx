'use client'

import type { ComponentProps, ReactNode } from 'react'

import { Button } from '../../button/button.client'
import { ActionIcon } from '../../icon/action-icon.client'
import type { FieldSize } from './field.client'
import { cn } from '../../../lib/utils'
import type { OptionalDisclosureActionVerb } from '../../../form/config/optional-disclosure-actions.lib'
import {
  optionalDisclosureActionButtonProps,
  type OptionalDisclosureActionPlacement,
} from '../../../form/optional-disclosure-action-size.lib'

type OptionalDisclosureActionProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size'> & {
  action: OptionalDisclosureActionVerb
  placement: OptionalDisclosureActionPlacement
  fieldSize: FieldSize
  children: ReactNode
}

/** Text add/edit/clear action for optional disclosure presence chrome. */
export function OptionalDisclosureAction({
  action,
  placement,
  fieldSize,
  children,
  className,
  ...props
}: OptionalDisclosureActionProps) {
  return (
    <Button
      {...optionalDisclosureActionButtonProps({ placement, fieldSize })}
      contentAlign={placement === 'standalone' ? 'start' : undefined}
      className={cn('shrink-0', className)}
      {...props}
    >
      <ActionIcon action={action} size="owner" />
      {children}
    </Button>
  )
}
