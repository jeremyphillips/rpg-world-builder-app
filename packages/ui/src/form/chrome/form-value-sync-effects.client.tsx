'use client'

import * as React from 'react'
import { useFormContext, useWatch, type UseFormReturn } from 'react-hook-form'

import { getArrayFieldMutators } from '../context/array-field-mutators.registry'
import { resolveFormValueSyncApplyResult, type FormValueSync } from '../field-config'
import { useOptionalFormSessionBaseline } from '../session/form-session-baseline.client'
import { areFormValuesEqual } from '../session/form-values-equal.lib'
import {
  listChangedDriverKeys,
  mergeDefaultsIntoCurrentValues,
  readDriverValuesFromDocument,
  resolveSyncBaselineDocument,
} from './form-value-sync-driver.lib'
import { collectPatchTopLevelKeys, shouldSkipSyncWrite } from './form-value-sync-patch-apply.lib'
import {
  flattenPatchToLeafSetValues,
  VALUE_SYNC_SET_VALUE_OPTIONS,
} from './form-value-sync-patch.lib'

function applyValueSyncPatchEntry(
  form: UseFormReturn,
  key: string,
  value: unknown,
  options: {
    sync: FormValueSync
    changedKeys: string[]
    patchTopLevelKeys: readonly string[]
  },
): void {
  const mutators = getArrayFieldMutators(form.control, key)
  if (mutators && Array.isArray(value)) {
    if (
      shouldSkipSyncWrite(form, key, value, {
        sync: options.sync,
        changedKeys: options.changedKeys,
        patchTopLevelKeys: options.patchTopLevelKeys,
      })
    ) {
      return
    }
    const live = form.getValues(key)
    if (Array.isArray(live) && areFormValuesEqual(live, value)) {
      return
    }
    mutators.replace(value as Record<string, unknown>[])
    return
  }
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const entry of flattenPatchToLeafSetValues({ [key]: value })) {
      if (
        shouldSkipSyncWrite(form, entry.path, entry.value, {
          sync: options.sync,
          changedKeys: options.changedKeys,
          patchTopLevelKeys: options.patchTopLevelKeys,
        })
      ) {
        continue
      }
      form.setValue(entry.path, entry.value, VALUE_SYNC_SET_VALUE_OPTIONS)
    }
    return
  }
  if (
    shouldSkipSyncWrite(form, key, value, {
      sync: options.sync,
      changedKeys: options.changedKeys,
      patchTopLevelKeys: options.patchTopLevelKeys,
    })
  ) {
    return
  }
  form.setValue(key, value, VALUE_SYNC_SET_VALUE_OPTIONS)
}

function buildValuesMap(dependsOn: readonly string[], watched: unknown): Record<string, unknown> {
  const watchedValues = Array.isArray(watched) ? watched : dependsOn.length === 1 ? [watched] : []
  const values: Record<string, unknown> = {}
  dependsOn.forEach((name, index) => {
    values[name] = watchedValues[index]
  })
  return values
}

/** Unregistered fields (`shouldUnregister`) read as undefined — fall back to mount defaults for sync patches. */
function resolveFormValuesForSync(form: UseFormReturn): Record<string, unknown> {
  const current = form.getValues() as Record<string, unknown>
  return mergeDefaultsIntoCurrentValues(current, form.formState.defaultValues)
}

export interface FormValueSyncEffectsProps {
  valueSyncs: FormValueSync[]
}

/** Applies configured value patches when driver fields change after initial mount. */
export function FormValueSyncEffects({ valueSyncs }: FormValueSyncEffectsProps) {
  const form = useFormContext()
  const session = useOptionalFormSessionBaseline(form.control)
  const allDeps = React.useMemo(
    () => [...new Set(valueSyncs.flatMap((sync) => sync.dependsOn))],
    [valueSyncs],
  )
  const watched = useWatch({
    name: allDeps.length > 0 ? allDeps : [],
    disabled: allDeps.length === 0,
  })
  const skipNextPassRef = React.useRef(true)
  const previousValuesRef = React.useRef<unknown[]>([])
  const lastSeededDriversRef = React.useRef<unknown[]>([])
  const lastSettledGenerationRef = React.useRef<number | null>(null)

  React.useLayoutEffect(() => {
    if (allDeps.length === 0) return
    const generation = session?.generation ?? 0
    const baseline = resolveSyncBaselineDocument(session?.baseline, form)
    const seededDrivers = readDriverValuesFromDocument(baseline, allDeps, form)
    const generationChanged = lastSettledGenerationRef.current !== generation
    const driverSeedChanged =
      listChangedDriverKeys(allDeps, seededDrivers, lastSeededDriversRef.current).length > 0

    if (!generationChanged && !driverSeedChanged) {
      return
    }

    lastSettledGenerationRef.current = generation
    lastSeededDriversRef.current = seededDrivers
    previousValuesRef.current = seededDrivers
    skipNextPassRef.current = true
  }, [allDeps, form, session?.baseline, session?.generation])

  React.useLayoutEffect(() => {
    if (allDeps.length === 0 || valueSyncs.length === 0) return

    const currentValues = buildValuesMap(allDeps, watched)
    const currentArray = allDeps.map((name) => currentValues[name])

    if (skipNextPassRef.current) {
      skipNextPassRef.current = false
      previousValuesRef.current = currentArray
      return
    }

    const changedKeys = listChangedDriverKeys(allDeps, currentArray, previousValuesRef.current)
    previousValuesRef.current = currentArray

    if (changedKeys.length === 0) return

    let formValues = resolveFormValuesForSync(form)
    for (const sync of valueSyncs) {
      if (!sync.dependsOn.some((name) => changedKeys.includes(name))) continue
      const applyResult = sync.apply(formValues, changedKeys)
      if (!applyResult) continue
      const { patch, clearPaths } = resolveFormValueSyncApplyResult(applyResult)
      const patchTopLevelKeys = collectPatchTopLevelKeys(patch)

      for (const path of clearPaths) {
        if (
          shouldSkipSyncWrite(form, path, undefined, {
            sync,
            changedKeys,
            patchTopLevelKeys,
            isClear: true,
          })
        ) {
          continue
        }
        form.unregister(path, { keepDefaultValue: false, keepDirty: false })
        form.setValue(path, undefined, {
          shouldDirty: true,
          shouldTouch: true,
          shouldValidate: true,
        })
      }
      if (Object.keys(patch).length === 0) {
        formValues = resolveFormValuesForSync(form)
        continue
      }
      for (const [key, value] of Object.entries(patch)) {
        applyValueSyncPatchEntry(form, key, value, {
          sync,
          changedKeys,
          patchTopLevelKeys,
        })
      }
      formValues = resolveFormValuesForSync(form)
    }
  }, [allDeps, form, session?.generation, valueSyncs, watched])

  return null
}
