'use client'

import type { ReactNode } from 'react'

import type {
  FieldRhythm,
  FormHeadingScale,
} from '../../../components/field/anatomy/field.variants'
import { cn } from '../../../lib/utils'
import { formHeadingRowActionSlotClasses } from './form-heading-row.variants'

export type FormHeadingRowProps = {
  nameCluster: ReactNode
  actions?: ReactNode
  hint?: ReactNode
  headingScale: FormHeadingScale
  rhythm?: FieldRhythm
  className?: string
  'data-field-heading-row'?: boolean
}

/**
 * Shared heading row anatomy — name cluster, trailing actions, full-width hint line.
 * Element-specific shells own semantics; this module owns layout only.
 */
export function FormHeadingRow({
  nameCluster,
  actions,
  hint,
  headingScale,
  rhythm = 'comfortable',
  className,
}: FormHeadingRowProps) {
  const stackedHint = Boolean(hint)

  return (
    <div
      data-field-heading-row=""
      className={cn(
        'ui-form-heading-row',
        headingScale === 'field'
          ? 'ui-form-heading-row--field'
          : cn(
              'ui-form-heading-row--structural',
              rhythm === 'compact'
                ? 'ui-form-heading-row--compact'
                : 'ui-form-heading-row--comfortable',
            ),
        stackedHint && 'ui-form-heading-row--stacked-hint',
        !stackedHint && 'ui-form-heading-row--single-line',
        className,
      )}
    >
      <div className="ui-form-heading-row__body">
        <div className="ui-form-heading-row__name-column">
          <div className="ui-form-heading-row__name">{nameCluster}</div>
        </div>
        {actions ? <div className={formHeadingRowActionSlotClasses}>{actions}</div> : null}
      </div>
      {hint ? <div className="ui-form-heading-row__hint">{hint}</div> : null}
    </div>
  )
}
