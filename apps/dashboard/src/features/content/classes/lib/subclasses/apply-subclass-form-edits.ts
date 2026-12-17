import type { Subclass } from '@rpg/contracts'
import { areFormValuesEqual } from '@rpg/ui/form'

import type { SubclassFormValues } from './subclass-form-fields'
import { getMergedSubclassFormValues, type SubclassDraft } from './subclass-editor-state'
import { isSubclassFormValuesLike } from './subclass-form-value-snapshot'

export function applySubclassFormEdits(
  current: Record<string, Partial<SubclassFormValues>>,
  selectedId: string,
  values: SubclassFormValues,
  subclasses: Subclass[],
  drafts: SubclassDraft[],
): Record<string, Partial<SubclassFormValues>> {
  if (!isSubclassFormValuesLike(values)) return current

  const base = getMergedSubclassFormValues(selectedId, subclasses, drafts, {})

  if (areFormValuesEqual(values, base)) {
    if (!(selectedId in current)) return current
    const copy = { ...current }
    delete copy[selectedId]
    return copy
  }

  const stored = current[selectedId]
  if (stored && isSubclassFormValuesLike(stored) && areFormValuesEqual(values, stored)) {
    return current
  }

  return { ...current, [selectedId]: values }
}
