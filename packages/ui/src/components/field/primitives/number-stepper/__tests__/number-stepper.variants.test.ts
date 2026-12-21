import { describe, expect, it } from 'vitest'

import { UI_FIELD_CONTROL_NUMERIC_CLASS } from '../../../anatomy/field-control.styles'
import {
  numberStepperButtonVariants,
  numberStepperInputVariants,
  numberStepperPrefixedInputVariants,
  numberStepperRootVariants,
  numberStepperRootWidthClass,
  numberStepperPrefixedInputSlotWidthClasses,
  numberStepperPrefixedValueSlotWidthPx,
  numberStepperPrefixedWidthVariants,
  numberStepperValuePrefixExtraPx,
  numberStepperValueSlotWidthPx,
  numberStepperWidthVariants,
  resolveNumberStepperSize,
  resolveNumberStepperSizeFromFieldSize,
} from '../number-stepper.variants'

describe('numberStepperWidthVariants', () => {
  it('uses fixed value-slot px and tier side columns', () => {
    expect(numberStepperWidthVariants.xs[1]).toBe(
      `w-[calc(${numberStepperValueSlotWidthPx.xs[1]}px+3rem)]`,
    )
    expect(numberStepperWidthVariants.sm[2]).toBe(
      `w-[calc(${numberStepperValueSlotWidthPx.sm[2]}px+4rem)]`,
    )
    expect(numberStepperWidthVariants.md[2]).toBe(
      `w-[calc(${numberStepperValueSlotWidthPx.md[2]}px+4rem)]`,
    )
    expect(numberStepperWidthVariants.lg[5]).toBe(
      `w-[calc(${numberStepperValueSlotWidthPx.lg[5]}px+4rem)]`,
    )
  })

  it('widens the value slot when a plus prefix is shown', () => {
    expect(numberStepperPrefixedValueSlotWidthPx.md[2]).toBe(
      numberStepperValueSlotWidthPx.md[2] + numberStepperValuePrefixExtraPx,
    )
    expect(numberStepperPrefixedInputSlotWidthClasses.md[2]).toContain('w-[48px]')
    expect(numberStepperPrefixedWidthVariants.md[2]).toBe(
      `w-[calc(${numberStepperPrefixedValueSlotWidthPx.md[2]}px+4rem)]`,
    )
  })

  it('pairs stepper buttons with tier-appropriate hit targets', () => {
    expect(numberStepperButtonVariants({ size: 'xs' })).toContain(
      'ui-compact-control--stepper-button-xs',
    )
    expect(numberStepperButtonVariants({ size: 'sm' })).toContain(
      'ui-compact-control--stepper-button-sm',
    )
    expect(numberStepperButtonVariants({ size: 'md' })).toContain(
      'ui-compact-control--stepper-button-md',
    )
    expect(numberStepperButtonVariants({ size: 'lg' })).toContain(
      'ui-compact-control--stepper-button-lg',
    )
  })

  it('emits semantic button block and appearance modifiers', () => {
    const classes = numberStepperButtonVariants({ size: 'md' })
    expect(classes).toContain('ui-number-stepper__button')
    expect(classes).toContain('ui-number-stepper__button--appearance-default')
    expect(classes).not.toContain('focus-visible:ring-2')
    expect(classes).not.toContain('ui-focus-ring')
  })

  it('uses isolated appearance without ui-border--subtle', () => {
    const classes = numberStepperButtonVariants({ appearance: 'isolated', size: 'xs' })
    expect(classes).toContain('ui-number-stepper__button--appearance-isolated')
    expect(classes).not.toContain('ui-border--subtle')
    expect(classes).not.toContain('border-border-faint')
  })
})

describe('xs inline-row tier', () => {
  it('keeps the button track flush with the root height', () => {
    expect(numberStepperButtonVariants({ size: 'xs' })).toContain(
      'ui-compact-control--stepper-button-xs',
    )
    expect(numberStepperRootVariants({ size: 'xs' })).toContain('ui-number-stepper--xs')
    expect(numberStepperRootVariants({ size: 'xs' })).toContain('ui-number-stepper')
  })

  it('bills the root width against a 3rem button track', () => {
    expect(numberStepperRootWidthClass('xs', 1)).toBe(
      `w-[calc(${numberStepperValueSlotWidthPx.xs[1]}px+3rem)]`,
    )
    expect(numberStepperRootWidthClass('xs', 1, true)).toBe(
      `w-[calc(${numberStepperPrefixedValueSlotWidthPx.xs[1]}px+3rem)]`,
    )
    expect(numberStepperRootWidthClass('sm', 1, true)).toBe(
      `w-[calc(${numberStepperPrefixedValueSlotWidthPx.sm[1]}px+4rem)]`,
    )
  })

  it('carries the min-boundary remove treatment', () => {
    const classes = numberStepperButtonVariants({ size: 'xs', minBoundary: 'remove' })
    expect(classes).toContain('ui-compact-control--stepper-button-xs')
    expect(classes).toContain('ui-number-stepper__button--remove')
  })
})

describe('resolveNumberStepperSizeFromFieldSize', () => {
  it('maps field xs/sm/md/lg to matching stepper tiers', () => {
    expect(resolveNumberStepperSizeFromFieldSize('xs')).toBe('xs')
    expect(resolveNumberStepperSizeFromFieldSize('sm')).toBe('sm')
    expect(resolveNumberStepperSizeFromFieldSize('md')).toBe('md')
    expect(resolveNumberStepperSizeFromFieldSize('lg')).toBe('lg')
  })

  it('prefers an explicit size override', () => {
    expect(resolveNumberStepperSize('xs', 'md')).toBe('xs')
    expect(resolveNumberStepperSize(undefined, 'sm')).toBe('sm')
  })
})

describe('numberStepperRootVariants', () => {
  it('assigns semantic size modifiers', () => {
    expect(numberStepperRootVariants({ size: 'xs' })).toContain('ui-number-stepper--xs')
    expect(numberStepperRootVariants({ size: 'sm' })).toContain('ui-number-stepper--sm')
    expect(numberStepperRootVariants({ size: 'md' })).toContain('ui-number-stepper--md')
    expect(numberStepperRootVariants({ size: 'lg' })).toContain('ui-number-stepper--lg')
  })

  it('assigns bordered and locked modifiers', () => {
    expect(numberStepperRootVariants({ bordered: true })).toContain('ui-number-stepper--bordered')
    expect(numberStepperRootVariants({ locked: true })).toContain('ui-number-stepper--locked')
  })
})

describe('numberStepper value slot numeric appearance', () => {
  it('applies ui-field-control--numeric on bordered and prefixed inputs', () => {
    expect(numberStepperInputVariants({ size: 'md' })).toContain(UI_FIELD_CONTROL_NUMERIC_CLASS)
    expect(numberStepperInputVariants({ size: 'md' })).toContain('ui-number-stepper__value')
    expect(numberStepperPrefixedInputVariants).toContain(UI_FIELD_CONTROL_NUMERIC_CLASS)
  })
})
