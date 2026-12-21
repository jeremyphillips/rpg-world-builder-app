import { cva, type VariantProps } from 'class-variance-authority'

import type { BorderStrength } from '../../border-strength/border-strength'
import type { FieldRhythm } from '../anatomy/field.variants'

/** Horizontal gutter on each side of an in-row pipe divider (`p-8` / `p-6` flanking). */
export const FIELD_ROW_DIVIDER_GUTTER_PX = {
  comfortable: 64,
  compact: 48,
} as const satisfies Record<FieldRhythm, number>

const fieldRowDividerStrengthClasses = {
  subtle: 'ui-field-row-divider--tone-subtle',
  default: 'ui-field-row-divider--tone-default',
  strong: 'ui-field-row-divider--tone-strong',
} satisfies Record<BorderStrength, string>

export const fieldRowDividerVariants = cva('ui-field-row-divider', {
  variants: {
    tone: fieldRowDividerStrengthClasses,
    rhythm: {
      comfortable: 'ui-field-row-divider--comfortable',
      compact: 'ui-field-row-divider--compact',
    },
  },
  defaultVariants: {
    tone: 'subtle',
    rhythm: 'comfortable',
  },
})

export type FieldRowDividerVariantProps = VariantProps<typeof fieldRowDividerVariants>

/** Inserts `auto` divider tracks between resolved field column tracks. */
export function interleaveFieldRowDividerTracks(fieldTracks: readonly string[]): string[] {
  if (fieldTracks.length <= 1) return [...fieldTracks]

  const interleaved: string[] = []
  for (let index = 0; index < fieldTracks.length; index += 1) {
    if (index > 0) interleaved.push('auto')
    interleaved.push(fieldTracks[index]!)
  }
  return interleaved
}
