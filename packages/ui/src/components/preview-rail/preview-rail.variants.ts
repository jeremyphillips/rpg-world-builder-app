import { cva } from 'class-variance-authority'

/** Horizontal inset for card chrome. Plain chrome leaves padding to the host. */
export const previewRailSectionInsetVariants = cva('', {
  variants: {
    chrome: {
      card: 'px-4',
      plain: '',
    },
  },
  defaultVariants: {
    chrome: 'card',
  },
})
