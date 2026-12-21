'use client'

import * as React from 'react'

import { type ButtonVariantProps } from './button.variants'
import { resolveButtonAppearance } from './resolve-button-appearance'
import { type TextActionTone } from '../typography/text-action/text-action.variants'
import type { ButtonWidthAllocation } from '../../styles/semantic-control-button-consumer.lib'
import type { ButtonContentAlign } from './resolve-button-chrome.lib'
import { findBannedButtonConsumerStyleKeys } from '../../styles/semantic-control-button-consumer.lib'
import { ButtonContractError } from './button-contract.lib'

type ButtonSharedProps = {
  size?: ButtonVariantProps['size']
  width?: ButtonWidthAllocation
  contentAlign?: ButtonContentAlign
}

/** Props for wrappers that forward `variant` without exposing `tone`. */
export type ButtonForwardingProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'style'
> &
  ButtonSharedProps & {
    variant: ButtonVariantProps['variant']
    className?: string
    style?: React.CSSProperties
  }

export type ButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'style'
> &
  ButtonSharedProps & {
    className?: string
    style?: React.CSSProperties
  } & (
    | { variant: Exclude<ButtonVariantProps['variant'], 'text'>; tone?: never }
    | { variant: 'text'; tone?: TextActionTone }
  )

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, type = 'button', tone, width, contentAlign, style, ...props },
    ref,
  ) => {
    const styleViolations = findBannedButtonConsumerStyleKeys(style)
    if (styleViolations.length > 0) {
      throw new ButtonContractError(
        `Button: consumer style overrides are limited to external layout — style overrides: ${styleViolations.join(', ')}.`,
      )
    }

    return (
      <button
        ref={ref}
        type={type}
        style={style}
        className={resolveButtonAppearance({ variant, size, tone, className, width, contentAlign })}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { Button }
