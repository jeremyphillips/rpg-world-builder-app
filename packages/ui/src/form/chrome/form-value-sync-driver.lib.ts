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

export function mergeDefaultsIntoCurrentValues(
  current: Record<string, unknown>,
  defaults: DefaultValues<FieldValues> | undefined,
): Record<string, unknown> {
  const base = (defaults ?? {}) as Record<string, unknown>
  const keys = new Set([...Object.keys(base), ...Object.keys(current)])
  const merged: Record<string, unknown> = {}
  for (const key of keys) {
    const currentValue = current[key]
    const defaultValue = base[key]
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
      )
      continue
    }
    merged[key] = currentValue
  }
  return merged
}
