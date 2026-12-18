import {
  areFormValuesEqual,
  isFormSubtreeDiverged,
  omitHiddenFormPathsForItems,
  readFormValuePath,
  type FormItem,
} from '@rpg/ui/form'

import type {
  FormSaveLifecycleEqualityLayer,
  FormSaveLifecyclePathDivergence,
} from './form-save-lifecycle.types'

function asFormRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function enumerateStructuralPaths(...documents: unknown[]): string[] {
  const paths = new Set<string>()

  function walk(value: unknown, prefix: string): void {
    if (prefix.length > 0) {
      paths.add(prefix)
    }
    if (Array.isArray(value)) {
      value.forEach((row, index) => {
        const child = prefix.length === 0 ? String(index) : `${prefix}.${index}`
        walk(row, child)
      })
      return
    }
    if (typeof value === 'object' && value !== null) {
      for (const key of Object.keys(value as Record<string, unknown>)) {
        const child = prefix.length === 0 ? key : `${prefix}.${key}`
        walk((value as Record<string, unknown>)[key], child)
      }
    }
  }

  for (const document of documents) {
    walk(document, '')
  }

  return [...paths]
}

function isLeafDivergencePath(path: string, divergedPaths: Set<string>): boolean {
  for (const other of divergedPaths) {
    if (other !== path && other.startsWith(`${path}.`)) {
      return false
    }
  }
  return true
}

/** Participating subtree path-level divergence vs session baseline (raw-form layer). */
export function buildFormSaveLifecyclePathDivergenceReport(input: {
  baseline: unknown
  settledLive: unknown
  items?: readonly FormItem[]
  equalityLayer?: FormSaveLifecycleEqualityLayer
}): FormSaveLifecyclePathDivergence[] {
  const layer = input.equalityLayer ?? 'raw-form'
  const baselineRecord = asFormRecord(input.baseline)
  const currentRecord = asFormRecord(input.settledLive)
  const participatingBaseline = omitHiddenFormPathsForItems(
    input.baseline,
    input.items,
    baselineRecord,
  )
  const participatingCurrent = omitHiddenFormPathsForItems(
    input.settledLive,
    input.items,
    currentRecord,
  )

  if (areFormValuesEqual(participatingBaseline, participatingCurrent)) {
    return []
  }

  const structuralPaths = enumerateStructuralPaths(participatingBaseline, participatingCurrent)
  const divergedPaths = new Set(
    structuralPaths.filter((path) =>
      isFormSubtreeDiverged(participatingBaseline, participatingCurrent, path),
    ),
  )

  return [...divergedPaths]
    .filter((path) => path.length > 0 && isLeafDivergencePath(path, divergedPaths))
    .sort((a, b) => a.localeCompare(b))
    .map((path) => ({
      path,
      baseline: readFormValuePath(participatingBaseline, path),
      current: readFormValuePath(participatingCurrent, path),
      equalityLayer: layer,
    }))
}
