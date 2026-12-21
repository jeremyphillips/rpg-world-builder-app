import {
  BUTTON_APPEARANCE_SPECS,
  BUTTON_SIZE_SPECS,
  BUTTON_DEFAULT_LABELED_SIZE,
  type ButtonAppearanceKey,
  type ButtonSizeKey,
} from './button.styles'
import type { ButtonSize, ButtonVariant } from './button.variants'

const APPEARANCE_SET = new Set<string>(BUTTON_APPEARANCE_SPECS.map((spec) => spec.appearance))
const SIZE_SET = new Set<string>(BUTTON_SIZE_SPECS.map((spec) => spec.size))

export class ButtonContractError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ButtonContractError'
  }
}

export function isButtonAppearance(value: unknown): value is ButtonAppearanceKey {
  return typeof value === 'string' && APPEARANCE_SET.has(value)
}

export function isButtonSize(value: unknown): value is ButtonSizeKey {
  return typeof value === 'string' && SIZE_SET.has(value)
}

/** BC-001: absent, null, and unknown values must not coerce to primary. */
export function assertButtonAppearance(
  variant: unknown,
  context = 'Button appearance',
): asserts variant is ButtonVariant {
  if (variant == null || variant === '') {
    throw new ButtonContractError(
      `${context}: variant is required — pass an explicit appearance (for example primary, outline, ghost, text).`,
    )
  }
  if (!isButtonAppearance(variant)) {
    throw new ButtonContractError(
      `${context}: unsupported variant ${JSON.stringify(variant)}. Valid appearances: ${[...APPEARANCE_SET].join(', ')}.`,
    )
  }
}

export function assertButtonSize(
  size: unknown,
  context = 'Button size',
): asserts size is ButtonSizeKey {
  if (size == null || size === '') {
    throw new ButtonContractError(`${context}: size must be a non-empty value when provided.`)
  }
  if (!isButtonSize(size)) {
    throw new ButtonContractError(
      `${context}: unsupported size ${JSON.stringify(size)}. Valid sizes: ${[...SIZE_SET].join(', ')}.`,
    )
  }
}

export function resolveEffectiveButtonSize(size?: ButtonSize): ButtonSize {
  if (size != null) {
    assertButtonSize(size)
    return size
  }
  return BUTTON_DEFAULT_LABELED_SIZE
}
