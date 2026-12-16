import { cva, type VariantProps } from 'class-variance-authority'

const sentenceConnectorProseClasses = {
  xs: 'text-style-field-sentence-connector-sm',
  sm: 'text-style-field-sentence-connector-sm',
  md: 'text-style-field-sentence-connector-md',
  lg: 'text-style-field-sentence-connector-lg',
} as const

const sentenceConnectorMonoSizeClasses = {
  xs: 'text-xs',
  sm: 'text-xs',
  md: 'text-md',
  lg: 'text-base',
} as const

/** Glue text between inline sentence controls — size follows field density. */
export const inlineSentenceConnectorVariants = cva('shrink-0', {
  variants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: '',
    },
    tone: {
      /** Sentence glue (for example `within`, `from`) — normal weight, field type scale. */
      prose: '',
      /** Same presentation as `prose`; kept for choose-count and legacy configs. */
      label: '',
      /** Grouped dice cluster separator (`d`, operators). */
      mono: 'px-2 font-mono font-medium text-foreground',
    },
  },
  compoundVariants: [
    ...(['prose', 'label'] as const).flatMap((tone) =>
      (['xs', 'sm', 'md', 'lg'] as const).map((size) => ({
        tone,
        size,
        class: sentenceConnectorProseClasses[size],
      })),
    ),
    ...(['xs', 'sm', 'md', 'lg'] as const).map((size) => ({
      tone: 'mono' as const,
      size,
      class: sentenceConnectorMonoSizeClasses[size],
    })),
  ],
  defaultVariants: {
    size: 'md',
    tone: 'prose',
  },
})

export type InlineSentenceConnectorVariantProps = VariantProps<
  typeof inlineSentenceConnectorVariants
>

/** Dice cluster alias — mono tone locked. */
export function diceFormulaSeparatorVariants(
  props: Pick<InlineSentenceConnectorVariantProps, 'size'>,
) {
  return inlineSentenceConnectorVariants({ ...props, tone: 'mono' })
}
