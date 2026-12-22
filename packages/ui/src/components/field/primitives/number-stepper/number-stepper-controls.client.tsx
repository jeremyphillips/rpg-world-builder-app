'use client'
import { Icon } from '../../../icon/icon'

import { ActionIcon } from '../../../icon/action-icon.client'
import {
  numberStepperButtonVariants,
  type NumberStepperButtonAppearance,
  type NumberStepperSize,
} from './number-stepper.variants'

export function NumberStepperDecreaseButton({
  showRemoveAtMin,
  leftDisabled,
  leftAriaLabel,
  appearance = 'default',
  onClick,
}: {
  showRemoveAtMin: boolean
  leftDisabled: boolean
  leftAriaLabel: string
  appearance?: NumberStepperButtonAppearance
  onClick: () => void
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={leftDisabled}
      aria-label={leftAriaLabel}
      className={numberStepperButtonVariants({
        appearance,
        minBoundary: showRemoveAtMin ? 'remove' : 'default',
      })}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {showRemoveAtMin ? (
        <ActionIcon action="remove" size="owner" />
      ) : (
        <Icon name="minus" size="owner" />
      )}
    </button>
  )
}

export function NumberStepperStepButton({
  direction,
  disabled,
  size: _size,
  appearance = 'default',
  'aria-label': ariaLabel,
  onClick,
}: {
  direction: 'increase' | 'decrease'
  disabled: boolean
  size: NumberStepperSize
  appearance?: NumberStepperButtonAppearance
  'aria-label': string
  onClick: () => void
}) {
  if (direction === 'decrease') {
    return (
      <NumberStepperDecreaseButton
        showRemoveAtMin={false}
        leftDisabled={disabled}
        leftAriaLabel={ariaLabel}
        appearance={appearance}
        onClick={onClick}
      />
    )
  }

  return (
    <NumberStepperIncreaseButton
      disabled={disabled}
      ariaLabel={ariaLabel}
      appearance={appearance}
      onClick={onClick}
    />
  )
}

export function NumberStepperIncreaseButton({
  disabled,
  ariaLabel,
  appearance = 'default',
  onClick,
}: {
  disabled: boolean
  ariaLabel: string
  appearance?: NumberStepperButtonAppearance
  onClick: () => void
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={disabled}
      aria-label={ariaLabel}
      className={numberStepperButtonVariants({ appearance })}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <Icon name="plus" size="owner" />
    </button>
  )
}
