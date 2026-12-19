import { cva } from 'class-variance-authority'

export type InlineMetadataRole = 'heading' | 'supporting'
export type InlineMetadataDensity = 'compact' | 'comfortable'
/** Cross-axis alignment when `wrap={false}` (flex row). Default keeps text baseline. */
export type InlineMetadataAlign = 'baseline' | 'center'

export const inlineMetadataRootVariants = cva('', {
  variants: {
    wrap: {
      false: 'flex min-w-0',
      true: '',
    },
    align: {
      baseline: '',
      center: '',
    },
  },
  compoundVariants: [
    {
      wrap: false,
      align: 'baseline',
      className: 'items-baseline',
    },
    {
      wrap: false,
      align: 'center',
      className: 'items-center',
    },
  ],
  defaultVariants: {
    align: 'baseline',
  },
})

export const inlineMetadataItemVariants = cva('', {
  variants: {
    role: {
      heading: '',
      supporting: 'text-muted-foreground',
    },
    wrap: {
      false: '',
      true: '',
    },
    align: {
      baseline: '',
      center: '',
    },
    truncate: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      wrap: false,
      truncate: true,
      className: 'min-w-0 shrink truncate',
    },
    {
      wrap: false,
      truncate: false,
      align: 'baseline',
      className: 'inline-flex shrink-0 items-baseline',
    },
    {
      wrap: false,
      truncate: false,
      align: 'center',
      className: 'inline-flex shrink-0 items-center',
    },
  ],
  defaultVariants: {
    align: 'baseline',
  },
})

/**
 * Separator chrome. Nowrap uses margin-only spacing + a centered glyph box.
 * Wrap uses nbsp glue in markup (no horizontal padding/margin).
 */
export const inlineMetadataSeparatorVariants = cva(
  'inline-flex shrink-0 items-center justify-center font-normal text-muted-foreground',
  {
    variants: {
      density: {
        compact: '',
        comfortable: '',
      },
      wrap: {
        false: '',
        true: '',
      },
      /** Opt-in. Default inherits so heading density stays a spacing token. */
      size: {
        xs: 'text-xs',
      },
    },
    compoundVariants: [
      {
        wrap: false,
        density: 'compact',
        className: 'mx-1',
      },
      {
        wrap: false,
        density: 'comfortable',
        className: 'mx-1.5',
      },
    ],
  },
)
