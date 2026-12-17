import type { FormItem } from '../field-config'
import { compileFormOwnership, type CompiledFormOwnership } from './compile-form-ownership.lib'
import { computeFormFieldStructureStamp } from './form-field-structure-stamp.lib'

const ownershipByStamp = new Map<string, CompiledFormOwnership>()

/**
 * Reuses {@link compileFormOwnership} for identical field-tree structure regardless of the
 * `fields` array reference.
 */
export function getMemoizedFormOwnership(
  fields: readonly FormItem[],
  formValues?: Record<string, unknown>,
): CompiledFormOwnership {
  const stamp = computeFormFieldStructureStamp(fields)
  const cached = ownershipByStamp.get(stamp)
  if (cached) return cached
  const compiled = compileFormOwnership(fields, formValues)
  ownershipByStamp.set(stamp, compiled)
  return compiled
}

/** Test-only: clears the structural ownership cache between cases. */
export function resetMemoizedFormOwnershipCacheForTests(): void {
  ownershipByStamp.clear()
}
