import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../../../lib/utils'
import { fieldControlVariants } from '../../anatomy/field-control.variants'
import { resolveFieldControlDigitsSizeClass } from '../../anatomy/field-control.styles'
import { fieldDigitWidthVariants } from '../../anatomy/field-digit-metrics'
import { fieldGroupedSegmentStartClasses } from '../../anatomy/field-input-chrome.variants'
import {
  resolveFieldGroupInputSegmentClasses,
  resolveFieldGroupInputSegmentDigitsTrailingClass,
} from '../../groups/field-group.styles'

export const numberInputRootVariants = 'group relative inline-flex'

/** Root classes when embedded inside a composite input shell (e.g. table-builder derived badge). */
export const numberInputCompositeShellRootClasses =
  'min-w-0 w-full flex-1 border-0 bg-transparent shadow-none'

/** Field classes when embedded inside a composite input shell. */
export const numberInputCompositeShellFieldClasses = 'rounded-l-md rounded-r-none'

const groupedNumberInputFieldSizeClasses = {
  xs: cn(
    resolveFieldGroupInputSegmentClasses('xs'),
    resolveFieldGroupInputSegmentDigitsTrailingClass('xs'),
    'ui-field-control--numeric',
  ),
  sm: cn(
    resolveFieldGroupInputSegmentClasses('sm'),
    resolveFieldGroupInputSegmentDigitsTrailingClass('sm'),
    'ui-field-control--numeric',
  ),
  md: cn(
    resolveFieldGroupInputSegmentClasses('md'),
    resolveFieldGroupInputSegmentDigitsTrailingClass('md'),
    'ui-field-control--numeric',
  ),
  lg: cn(
    resolveFieldGroupInputSegmentClasses('lg'),
    resolveFieldGroupInputSegmentDigitsTrailingClass('lg'),
    'ui-field-control--numeric',
  ),
} as const

export const numberInputFieldVariants = cva('', {
  variants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: '',
    },
    grouped: {
      true: fieldGroupedSegmentStartClasses,
      false: '',
    },
  },
  compoundVariants: [
    {
      grouped: false,
      size: 'xs',
      class: cn(
        fieldControlVariants({ size: 'xs' }),
        resolveFieldControlDigitsSizeClass('xs'),
        'ui-field-control--numeric',
      ),
    },
    {
      grouped: false,
      size: 'sm',
      class: cn(
        fieldControlVariants({ size: 'sm' }),
        resolveFieldControlDigitsSizeClass('sm'),
        'ui-field-control--numeric',
      ),
    },
    {
      grouped: false,
      size: 'md',
      class: cn(
        fieldControlVariants({ size: 'md' }),
        resolveFieldControlDigitsSizeClass('md'),
        'ui-field-control--numeric',
      ),
    },
    {
      grouped: false,
      size: 'lg',
      class: cn(
        fieldControlVariants({ size: 'lg' }),
        resolveFieldControlDigitsSizeClass('lg'),
        'ui-field-control--numeric',
      ),
    },
    {
      grouped: true,
      size: 'xs',
      class: groupedNumberInputFieldSizeClasses.xs,
    },
    {
      grouped: true,
      size: 'sm',
      class: groupedNumberInputFieldSizeClasses.sm,
    },
    {
      grouped: true,
      size: 'md',
      class: groupedNumberInputFieldSizeClasses.md,
    },
    {
      grouped: true,
      size: 'lg',
      class: groupedNumberInputFieldSizeClasses.lg,
    },
  ],
  defaultVariants: {
    size: 'md',
    grouped: false,
  },
})

export const numberInputStepperVariants = cva('ui-number-input__steppers', {
  variants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: 'ui-number-input__steppers--lg',
    },
    grouped: {
      true: 'ui-number-input__steppers--grouped',
      false: '',
    },
    disabled: {
      true: 'ui-number-input__steppers--disabled',
      false: '',
    },
  },
  defaultVariants: {
    size: 'md',
    grouped: false,
    disabled: false,
  },
})

export const numberInputStepperButtonVariants = cva('ui-number-input__step', {
  variants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: '',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})

export type NumberInputVariantProps = VariantProps<typeof numberInputFieldVariants>

/** @see fieldDigitWidthVariants — single source of truth for digit-based control widths. */
export const numberInputDigitsVariants = fieldDigitWidthVariants

export type NumberInputDigits = keyof (typeof numberInputDigitsVariants)['md']
