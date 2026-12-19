import type { CSSProperties } from 'react'

import type { ButtonVariantProps } from './button.variants'
import type { TextActionTone } from '../typography/text-action/text-action.variants'
import { resolveButtonChrome, type ResolveButtonChromeInput } from './resolve-button-chrome.lib'
import type { ButtonWidthAllocation } from '../../styles/semantic-control-button-consumer.lib'
import type { ButtonContentAlign } from './resolve-button-chrome.lib'

type ButtonAppearanceShared = {
  size?: ButtonVariantProps['size']
  className?: string
  style?: CSSProperties
  width?: ButtonWidthAllocation
  contentAlign?: ButtonContentAlign
}

/** Resolver input — `tone` is only meaningful when `variant` is `text`. */
export type ResolveButtonAppearanceProps = ButtonAppearanceShared & {
  variant: ButtonVariantProps['variant']
  tone?: TextActionTone
}

/** Full Button chrome class list — shared by `Button` and `ButtonLink`. */
export function resolveButtonAppearance(input: ResolveButtonAppearanceProps): string {
  return resolveButtonChrome(input as ResolveButtonChromeInput)
}
