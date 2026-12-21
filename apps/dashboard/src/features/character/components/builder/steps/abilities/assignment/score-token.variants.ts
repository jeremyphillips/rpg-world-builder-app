import { cva, type VariantProps } from 'class-variance-authority'

export const scoreTokenVariants = cva('dash-score-token', {
  variants: {
    size: {
      pool: 'dash-score-token--pool',
      assigned: 'dash-score-token--assigned text-style-score text-style-score--md',
    },
    surface: {
      token: 'dash-score-token--surface-token',
      plain: 'dash-score-token--plain',
      placeholder: 'dash-score-token--placeholder text-style-supporting',
    },
    interactive: {
      true: 'dash-score-token--interactive',
      false: '',
    },
    dragging: {
      true: 'dash-score-token--dragging',
      false: '',
    },
    dragOverlay: {
      true: 'dash-score-token--overlay',
      false: '',
    },
    sourceHidden: {
      true: 'dash-score-token--source-hidden',
      false: '',
    },
    disabled: {
      true: 'dash-score-token--disabled',
      false: '',
    },
  },
  defaultVariants: {
    size: 'pool',
    surface: 'token',
    interactive: false,
    dragging: false,
    dragOverlay: false,
    sourceHidden: false,
    disabled: false,
  },
})

export type ScoreTokenVariantProps = VariantProps<typeof scoreTokenVariants>

export function resolveScoreTokenSurface({
  surface,
  dragging,
  dragOverlay,
  sourceHidden,
}: {
  surface: NonNullable<ScoreTokenVariantProps['surface']>
  dragging?: boolean
  dragOverlay?: boolean
  sourceHidden?: boolean
}): NonNullable<ScoreTokenVariantProps['surface']> {
  if (surface === 'placeholder') return 'placeholder'
  if (dragOverlay || (dragging && !sourceHidden)) return 'token'
  return surface
}
