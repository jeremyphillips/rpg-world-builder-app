'use client'

import { cn } from '../../../lib/utils'
import { useFieldDerivedMetaContext } from './field-derived-meta-context.client'

export interface FieldDerivedMetaProps {
  /** When set, applied to the metadata region when rows are present. */
  id?: string
  className?: string
}

/** Renders derived metadata rows below the control band. Reads from `FieldDerivedMetaProvider`. */
export function FieldDerivedMeta({ id, className }: FieldDerivedMetaProps) {
  const { meta, reserveSpace } = useFieldDerivedMetaContext()
  const rows = meta?.rows ?? []
  const hasRows = rows.length > 0

  if (!hasRows && !reserveSpace) return null

  return (
    <div
      id={hasRows ? id : undefined}
      className={cn(
        'ui-field-derived-meta',
        reserveSpace && 'ui-field-derived-meta--reserve',
        className,
      )}
      aria-hidden={!hasRows || undefined}
    >
      {rows.map((row, index) =>
        row.label ? (
          <div key={row.label} className="ui-field-derived-meta__row">
            <span className="ui-field-derived-meta__label">{row.label}</span>
            <span className="ui-field-derived-meta__value">{row.value}</span>
          </div>
        ) : (
          <span key={`value-${index}`} className="ui-field-derived-meta__value">
            {row.value}
          </span>
        ),
      )}
    </div>
  )
}
