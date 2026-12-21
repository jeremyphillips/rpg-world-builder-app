import type { CSSProperties } from 'react'

import { cn } from '../../lib/utils'
import {
  findBannedButtonConsumerClasses,
  findBannedButtonConsumerStyleKeys,
  resolveButtonWidthClasses,
  type ButtonWidthAllocation,
} from '../../styles/semantic-control-button-consumer.lib'
import { ButtonContractError } from './button-contract.lib'
import { buttonVariants, type ButtonVariantProps } from './button.variants'
import type { TextActionTone } from '../typography/text-action/text-action.variants'
import { assertButtonAppearance, resolveEffectiveButtonSize } from './button-contract.lib'

function resolveTextButtonToneClass(tone?: TextActionTone): string | null {
  if (tone === 'accent') return 'ui-button--tone-accent'
  if (tone === 'danger') return 'ui-button--tone-danger'
  return null
}

export type ButtonContentAlign = 'start'

export type ResolveButtonChromeInput = {
  variant: ButtonVariantProps['variant']
  size?: ButtonVariantProps['size']
  tone?: TextActionTone
  className?: string
  style?: CSSProperties
  width?: ButtonWidthAllocation
  contentAlign?: ButtonContentAlign
}

function assertButtonConsumerSurface(
  input: Pick<ResolveButtonChromeInput, 'className' | 'style'>,
  context: string,
): void {
  const classViolations = findBannedButtonConsumerClasses(input.className)
  const styleViolations = findBannedButtonConsumerStyleKeys(input.style)
  if (classViolations.length === 0 && styleViolations.length === 0) return

  const parts: string[] = []
  if (classViolations.length > 0) {
    parts.push(`className overrides: ${classViolations.join(', ')}`)
  }
  if (styleViolations.length > 0) {
    parts.push(`style overrides: ${styleViolations.join(', ')}`)
  }
  throw new ButtonContractError(
    `${context}: consumer styling is limited to external layout — ${parts.join('; ')}.`,
  )
}

/** Full Button chrome class list with contract enforcement at the owning boundary. */
export function resolveButtonChrome({
  variant,
  size,
  tone,
  className,
  style,
  width,
  contentAlign,
}: ResolveButtonChromeInput): string {
  assertButtonAppearance(variant, 'resolveButtonChrome')
  assertButtonConsumerSurface({ className, style }, 'resolveButtonChrome')

  const effectiveSize = resolveEffectiveButtonSize(size)
  const resolvedVariant = variant

  return cn(
    buttonVariants({ variant: resolvedVariant, size: effectiveSize }),
    resolvedVariant === 'text' ? resolveTextButtonToneClass(tone) : null,
    resolveButtonWidthClasses(width),
    contentAlign === 'start' ? 'ui-button--content-align-start' : null,
    className,
  )
}
