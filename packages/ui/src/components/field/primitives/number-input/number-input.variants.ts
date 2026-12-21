import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../../../lib/utils'
import { fieldControlVariants } from '../../anatomy/field-control.variants'
import { resolveFieldControlDigitsSizeClass } from '../../anatomy/field-control.styles'
import { fieldDigitWidthVariants } from '../../anatomy/field-digit-metrics'
import {
  fieldDigitTrailingColumnClasses,
  fieldDigitTrailingPaddingClasses,
} from '../../anatomy/field-sizing.variants'
import { fieldGroupedSegmentStartClasses } from '../../anatomy/field-input-chrome.variants'
import { resolveFieldGroupInputSegmentClasses } from '../../groups/field-group.styles'

export const numberInputRootVariants = 'group relative inline-flex'

/** Root classes when embedded inside a composite input shell (e.g. table-builder derived badge). */
export const numberInputCompositeShellRootClasses =
  'min-w-0 w-full flex-1 border-0 bg-transparent shadow-none'

/** Field classes when embedded inside a composite input shell. */
export const numberInputCompositeShellFieldClasses = 'rounded-l-md rounded-r-none'

const groupedNumberInputFieldSizeClasses = {
  xs: cn(resolveFieldGroupInputSegmentClasses('xs'), fieldDigitTrailingPaddingClasses.xs),
  sm: cn(resolveFieldGroupInputSegmentClasses('sm'), fieldDigitTrailingPaddingClasses.sm),
  md: cn(resolveFieldGroupInputSegmentClasses('md'), fieldDigitTrailingPaddingClasses.md),
  lg: cn(resolveFieldGroupInputSegmentClasses('lg'), fieldDigitTrailingPaddingClasses.lg),
} as const

export const numberInputFieldVariants = cva(
  '[appearance:textfield] tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
  {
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
        class: cn(fieldControlVariants({ size: 'xs' }), resolveFieldControlDigitsSizeClass('xs')),
      },
      {
        grouped: false,
        size: 'sm',
        class: cn(fieldControlVariants({ size: 'sm' }), resolveFieldControlDigitsSizeClass('sm')),
      },
      {
        grouped: false,
        size: 'md',
        class: cn(fieldControlVariants({ size: 'md' }), resolveFieldControlDigitsSizeClass('md')),
      },
      {
        grouped: false,
        size: 'lg',
        class: cn(fieldControlVariants({ size: 'lg' }), resolveFieldControlDigitsSizeClass('lg')),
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
  },
)

export const numberInputStepperVariants = cva(
  'absolute inset-y-px right-px flex flex-col overflow-hidden border-l border-input bg-background/80',
  {
    variants: {
      size: {
        xs: fieldDigitTrailingColumnClasses.xs,
        sm: fieldDigitTrailingColumnClasses.sm,
        md: fieldDigitTrailingColumnClasses.md,
        lg: fieldDigitTrailingColumnClasses.lg,
      },
      grouped: {
        true: 'rounded-none',
        false: 'rounded-r-[calc(var(--radius-md)-1px)]',
      },
    },
    defaultVariants: {
      size: 'md',
      grouped: false,
    },
  },
)

export const numberInputStepperButtonVariants = cva(
  'inline-flex flex-1 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40',
  {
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
  },
)

export type NumberInputVariantProps = VariantProps<typeof numberInputFieldVariants>

/** @see fieldDigitWidthVariants — single source of truth for digit-based control widths. */
export const numberInputDigitsVariants = fieldDigitWidthVariants

export type NumberInputDigits = keyof (typeof numberInputDigitsVariants)['md']
