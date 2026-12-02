'use client'

import type { FieldSize } from './field-root.lib'
import { OptionalDisclosureInheritedLine } from './optional-disclosure-inherited-line.client'

export type OptionalDisclosureSourcePreviewContent = {
  label: string
  text: string
}

/** Subordinate inherited source shown above an open optional override editor. */
export function OptionalDisclosureSourcePreview({
  id,
  preview,
  size = 'md',
}: {
  id?: string
  preview?: OptionalDisclosureSourcePreviewContent
  size?: FieldSize
}) {
  if (!preview) return null

  return (
    <OptionalDisclosureInheritedLine
      id={id}
      size={size}
      leading={preview.label}
      value={preview.text}
      formatSourceLeading
    />
  )
}
