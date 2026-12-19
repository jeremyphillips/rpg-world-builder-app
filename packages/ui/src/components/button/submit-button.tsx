import type { ReactNode } from 'react'

import { Button, type ButtonForwardingProps } from './button.client'

export interface SubmitButtonProps extends Omit<ButtonForwardingProps, 'type' | 'variant'> {
  variant?: ButtonForwardingProps['variant']
  /** When true, the button is disabled and (if provided) shows `pendingLabel`. */
  pending?: boolean
  pendingLabel?: string
  children: ReactNode
}

/**
 * A `type="submit"` button that reflects an async pending state. The base
 * `Button` defaults to `type="button"`, so this forces the submit type.
 */
export function SubmitButton({
  pending = false,
  pendingLabel,
  children,
  disabled,
  variant = 'primary',
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" variant={variant} disabled={disabled || pending} {...props}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  )
}
