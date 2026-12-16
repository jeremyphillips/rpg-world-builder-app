'use client'

import { FieldMessageRegion } from '../anatomy/field-anatomy-regions'
import type { FieldSize } from '../anatomy/field.client'
import { FieldDerivedMeta } from '../anatomy/field-derived-meta.client'
import { useFieldDerivedMetaContext } from '../anatomy/field-derived-meta-context.client'

/** Derived metadata slot for fieldset shells that do not use `FieldLayout`. */
export function FieldsetDerivedMetaRegion({ id, size = 'md' }: { id: string; size?: FieldSize }) {
  const { meta, reserveSpace } = useFieldDerivedMetaContext()
  if (!meta?.rows.length && !reserveSpace) return null

  return (
    <FieldMessageRegion size={size}>
      <FieldDerivedMeta id={`${id}-derived-meta`} />
    </FieldMessageRegion>
  )
}
