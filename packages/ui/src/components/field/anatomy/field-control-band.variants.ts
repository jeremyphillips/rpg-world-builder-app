/**
 * Shared control-band sizing for field rows.
 *
 * Stacked fields emit flat three-region anatomy (label / control / message).
 * The control band sizes the control region; row subgrid aligns sibling regions.
 *
 * Reuses {@link FieldSizeToken} — do not introduce a parallel control-size vocabulary.
 * Heights match `fieldControlSizeClasses` (`xs` 24px / `sm` 32px / `md` 36px / `lg` 44px).
 */
import { cva, type VariantProps } from 'class-variance-authority'

import type { FieldSizeToken } from './field-sizing.variants'

export type FieldRowAlignment = 'control-edge' | 'start' | 'center' | 'stretch'
export type FieldControlBand = 'single-line' | 'content-sized'
/** `grid` is settings-style only in v1 — no multi-column label grid yet. */
export type FieldRowLayout = 'flow' | 'grid'

export const fieldControlBandVariants = cva('ui-field-control-band', {
  variants: {
    size: {
      xs: 'ui-field-control-band--xs',
      sm: 'ui-field-control-band--sm',
      md: 'ui-field-control-band--md',
      lg: 'ui-field-control-band--lg',
    } satisfies Record<FieldSizeToken, string>,
    band: {
      'single-line': 'ui-field-control-band--single-line',
      'content-sized': 'ui-field-control-band--content-sized',
    },
  },
  defaultVariants: {
    size: 'md',
    band: 'single-line',
  },
})

export type FieldControlBandVariantProps = VariantProps<typeof fieldControlBandVariants>

export const fieldRowVariants = cva('flex flex-wrap', {
  variants: {
    align: {
      'control-edge': 'items-end',
      start: 'items-start',
      center: 'items-center',
      stretch: 'items-stretch',
    } satisfies Record<FieldRowAlignment, string>,
    gap: {
      toolbar: 'gap-2',
      form: 'gap-6',
      compact: 'gap-4',
    },
    layout: {
      flow: '',
      /** Settings-style stub — same flex flow until a real multi-column row exists. */
      grid: '',
    } satisfies Record<FieldRowLayout, string>,
  },
  defaultVariants: {
    align: 'control-edge',
    gap: 'form',
    layout: 'flow',
  },
})

export type FieldRowVariantProps = VariantProps<typeof fieldRowVariants>
