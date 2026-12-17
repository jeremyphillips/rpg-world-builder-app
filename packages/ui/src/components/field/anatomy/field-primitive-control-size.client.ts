'use client'

import type { FieldSize } from './field.client'
import { useOptionalResolvedFieldControlSize } from './field.client'
import { DEFAULT_FIELD_SIZE, type FieldSizeToken } from './field-sizing.variants'

/** CVA `size` may be `null`; treat like omitted at the primitive boundary. */
function normalizePrimitiveExplicitSize(size: FieldSize | null | undefined): FieldSize | undefined {
  return size ?? undefined
}

/** Standalone omitted size, or nearest `Field.Root` control scale (explicit size ignored in-root). */
export function resolvePrimitiveControlSize(
  explicitSize: FieldSize | null | undefined,
  rootControlSize: FieldSize | undefined,
): FieldSizeToken {
  const normalizedExplicit = normalizePrimitiveExplicitSize(explicitSize)
  if (rootControlSize !== undefined) return rootControlSize
  return normalizedExplicit ?? DEFAULT_FIELD_SIZE
}

/** Primitive / composite control geometry — reads nearest field root only, not form density. */
export function usePrimitiveControlSize(explicitSize?: FieldSize | null): FieldSizeToken {
  const rootControlSize = useOptionalResolvedFieldControlSize()
  return resolvePrimitiveControlSize(explicitSize, rootControlSize)
}
