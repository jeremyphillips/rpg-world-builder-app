'use client'

import type { FieldSize } from './field.client'
import { useOptionalResolvedFieldControlSize } from './field.client'
import { DEFAULT_FIELD_SIZE, type FieldSizeToken } from './field-sizing.variants'

/** Standalone omitted size, or nearest `Field.Root` control scale (explicit size ignored in-root). */
export function resolvePrimitiveControlSize(
  explicitSize: FieldSize | undefined,
  rootControlSize: FieldSize | undefined,
): FieldSizeToken {
  if (rootControlSize !== undefined) return rootControlSize
  return explicitSize ?? DEFAULT_FIELD_SIZE
}

/** Primitive / composite control geometry — reads nearest field root only, not form density. */
export function usePrimitiveControlSize(explicitSize?: FieldSize): FieldSizeToken {
  const rootControlSize = useOptionalResolvedFieldControlSize()
  return resolvePrimitiveControlSize(explicitSize, rootControlSize)
}
