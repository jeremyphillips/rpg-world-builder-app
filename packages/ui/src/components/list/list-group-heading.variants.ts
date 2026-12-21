import { cva, type VariantProps } from 'class-variance-authority'

/** Section band above grouped list rows — hosts own listbox group / nav section semantics. */
export const listGroupHeadingVariants = cva('ui-list-group-heading', {
  variants: {
    first: {
      true: 'ui-list-group-heading--first',
      false: '',
    },
    follows: {
      none: '',
      complete: 'ui-list-group-heading--follows-complete',
      truncated: '',
    },
    familyBack: {
      true: 'ui-list-group-heading--family-back',
      false: '',
    },
  },
  defaultVariants: {
    first: false,
    follows: 'none',
    familyBack: false,
  },
})

export type ListGroupHeadingVariantProps = VariantProps<typeof listGroupHeadingVariants>
