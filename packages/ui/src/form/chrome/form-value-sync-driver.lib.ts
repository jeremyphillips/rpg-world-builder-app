import type { DefaultValues, FieldValues, UseFormReturn } from 'react-hook-form'

import { readFormValuePath } from '../session/form-document-divergence.lib'
import { areFormValuesEqual } from '../session/form-values-equal.lib'

export function resolveSyncBaselineDocument(
  sessionBaseline: unknown | undefined,
  form: UseFormReturn<FieldValues>,
): unknown {
  if (sessionBaseline !== undefined) return sessionBaseline
  const defaults = form.formState.defaultValues
  if (defaults !== undefined) return defaults
  return form.getValues()
}

export function readDriverValuesFromDocument(
  document: unknown,
  dependsOn: readonly string[],
  form: UseFormReturn<FieldValues>,
): unknown[] {
  return dependsOn.map((name) => {
    const fromDocument = readFormValuePath(document, name)
    if (fromDocument !== undefined) return fromDocument
    return form.getValues(name)
  })
}

export function listChangedDriverKeys(
  dependsOn: readonly string[],
  currentValues: readonly unknown[],
  previousValues: readonly unknown[],
): string[] {
  return dependsOn.filter(
    (_name, index) => !areFormValuesEqual(currentValues[index], previousValues[index]),
  )
}

function isMergeableFormRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function dirtyFieldSubtree(
  dirtyFields: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> | undefined {
  if (!dirtyFields || !(key in dirtyFields)) return undefined
  const entry = dirtyFields[key]
  if (entry === true) return {}
  if (isMergeableFormRecord(entry)) return entry
  return {}
}

function isDirtyFieldSubtree(
  dirtyFields: Record<string, unknown> | undefined,
  key: string,
): boolean {
  return Boolean(dirtyFields && key in dirtyFields)
}

export function mergeDefaultsIntoCurrentValues(
  current: Record<string, unknown>,
  defaults: DefaultValues<FieldValues> | undefined,
  dirtyFields?: Record<string, unknown>,
): Record<string, unknown> {
  const base = (defaults ?? {}) as Record<string, unknown>
  const keys = new Set([...Object.keys(base), ...Object.keys(current)])
  const merged: Record<string, unknown> = {}
  for (const key of keys) {
    const currentValue = current[key]
    const defaultValue = base[key]
    const subtreeDirty = isDirtyFieldSubtree(dirtyFields, key)

    // RHF marks whole unregistered branches dirty when another field changes.
    // An absent parent with descendant flags is not an explicit clear.
    if (!(key in current) && isMergeableFormRecord(dirtyFields?.[key])) {
      merged[key] = defaultValue
      continue
    }
    if (subtreeDirty) {
      if (currentValue === undefined) {
        merged[key] = undefined
        continue
      }
      if (isMergeableFormRecord(currentValue) && isMergeableFormRecord(defaultValue)) {
        merged[key] = mergeDefaultsIntoCurrentValues(
          currentValue,
          defaultValue as DefaultValues<FieldValues>,
          dirtyFieldSubtree(dirtyFields, key),
        )
        continue
      }
      merged[key] = currentValue
      continue
    }

    if (currentValue === undefined) {
      merged[key] = defaultValue
      continue
    }
    if (defaultValue === undefined) {
      merged[key] = currentValue
      continue
    }
    if (isMergeableFormRecord(currentValue) && isMergeableFormRecord(defaultValue)) {
      merged[key] = mergeDefaultsIntoCurrentValues(
        currentValue,
        defaultValue as DefaultValues<FieldValues>,
        dirtyFieldSubtree(dirtyFields, key),
      )
      continue
    }
    merged[key] = currentValue
  }
  return merged
}
