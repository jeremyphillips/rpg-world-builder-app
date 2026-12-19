'use client'

import * as React from 'react'

import { renderNavigableLinkRoot } from '../navigation/navigable-link-root.lib'
import { resolveButtonAppearance } from './resolve-button-appearance'
import type { ButtonVariantProps } from './button.variants'
import type { TextActionTone } from '../typography/text-action/text-action.variants'
import { ButtonContractError } from './button-contract.lib'
import {
  findBannedButtonConsumerClasses,
  findBannedButtonConsumerStyleKeys,
  type ButtonWidthAllocation,
} from '../../styles/semantic-control-button-consumer.lib'
import type { ButtonContentAlign } from './resolve-button-chrome.lib'

type ButtonLinkSharedProps = {
  link: React.ReactElement
  children: React.ReactNode
  className?: string
  size?: ButtonVariantProps['size']
  width?: ButtonWidthAllocation
  contentAlign?: ButtonContentAlign
  style?: React.CSSProperties
}

export type ButtonLinkProps = ButtonLinkSharedProps &
  (
    | { variant: Exclude<ButtonVariantProps['variant'], 'text'>; tone?: never }
    | { variant: 'text'; tone?: TextActionTone }
  )

function assertNavigableLinkConsumerSurface(
  link: React.ReactElement,
  wrapperClassName?: string,
  wrapperStyle?: React.CSSProperties,
) {
  if (!React.isValidElement(link)) return
  const linkProps = link.props as { className?: string; style?: React.CSSProperties }
  const classViolations = [
    ...findBannedButtonConsumerClasses(wrapperClassName),
    ...findBannedButtonConsumerClasses(linkProps.className),
  ]
  const styleViolations = [
    ...findBannedButtonConsumerStyleKeys(wrapperStyle),
    ...findBannedButtonConsumerStyleKeys(linkProps.style),
  ]
  if (classViolations.length === 0 && styleViolations.length === 0) return

  const parts: string[] = []
  if (classViolations.length > 0) {
    parts.push(`className overrides: ${[...new Set(classViolations)].sort().join(', ')}`)
  }
  if (styleViolations.length > 0) {
    parts.push(`style overrides: ${[...new Set(styleViolations)].sort().join(', ')}`)
  }
  throw new ButtonContractError(
    `ButtonLink: consumer styling is limited to external layout — ${parts.join('; ')}.`,
  )
}

function warnButtonLinkProps(link: React.ReactElement) {
  if (process.env.NODE_ENV !== 'development') {
    return
  }
  if (!React.isValidElement(link)) {
    console.warn('ButtonLink: `link` must be a single React element.')
    return
  }
  const linkChildren = (link.props as { children?: React.ReactNode }).children
  if (linkChildren != null && linkChildren !== '') {
    console.warn('ButtonLink: put label content in `children`, not on the `link` element.')
  }
}

const ButtonLink = React.forwardRef<HTMLElement, ButtonLinkProps>(
  ({ link, children, className, variant, size, tone, width, contentAlign, style }, ref) => {
    warnButtonLinkProps(link)
    assertNavigableLinkConsumerSurface(link, className, style)

    return renderNavigableLinkRoot(
      link,
      resolveButtonAppearance({ variant, size, tone, className, width, contentAlign, style }),
      children,
      {},
      ref,
    )
  },
)
ButtonLink.displayName = 'ButtonLink'

export { ButtonLink }
