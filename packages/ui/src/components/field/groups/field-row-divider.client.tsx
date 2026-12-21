'use client'

import type { BorderStrength } from '../../border-strength/border-strength'
import { fieldRowDividerVariants } from './field-row-divider.variants'
import type { FieldRhythm } from '../anatomy/field.variants'

export interface FieldRowDividerProps {
  tone?: BorderStrength
  rhythm?: FieldRhythm
}

/** Vertical pipe between anatomy-grid row siblings — geometry on `ui-field-row-divider`. */
export function FieldRowDivider({ tone, rhythm }: FieldRowDividerProps) {
  return (
    <div
      data-field-row-divider=""
      aria-hidden
      className={fieldRowDividerVariants({ tone, rhythm })}
    />
  )
}
