'use client'

/**
 * React hook that wires array "Add" interactions to `useFieldArray`.
 *
 * Exposes `appendItem` for the plain button path, `appendItemWithDefaults` for
 * explicit payloads / add-menu merges, and live `addActionMenuItems` with
 * duplicate-policy presentation applied.
 */
import * as React from 'react'
import type { UseFieldArrayAppend, UseFieldArrayReturn } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import type { ArrayAddMenuPresentationMap } from '../../config/array/array-add-menu.lib'
import { resolveArrayAcquisitionPath } from '../../config/array/array-acquisition-path.lib'
import { buildArrayAddMenuItems } from '../../config/array/array-add-menu.lib'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { resolveArrayAddAction } from '../../config/array/array-item-config.lib'
import type { ValidationSessionExpandKey } from '../../errors'
import type { ArrayConfig } from '../../field-config'
import { getArrayFieldMutators } from '../../context/array-field-mutators.registry'
import {
  assertAppendPayload,
  buildArrayAddMenuExpandKeys,
  buildStaticArrayItemDefaults,
  mergeArrayAddMenuDefaults,
  resolveArrayAppendDefaults,
  scheduleArrayItemFocus,
} from './array-field-append.lib'

const ARRAY_WRITE = { shouldDirty: true, shouldTouch: true, shouldValidate: true } as const

type UseArrayFieldAppendOptions = {
  config: ArrayConfig
  fullName: string
  fields: UseFieldArrayReturn['fields']
  append: UseFieldArrayAppend<Record<string, unknown>>
  getValues: (name: string) => unknown
  watchedItems: unknown[] | undefined
  collapsible: boolean
  defaultCollapsed?: boolean
  itemCollapseKey: string | undefined
  addValidationSessionExpandKeys: (keys: readonly ValidationSessionExpandKey[]) => void
}

export function useArrayFieldAppend({
  config,
  fullName,
  fields,
  append,
  getValues,
  watchedItems,
  collapsible,
  defaultCollapsed = false,
  itemCollapseKey,
  addValidationSessionExpandKeys,
}: UseArrayFieldAppendOptions) {
  const staticItemDefaults = React.useMemo(
    () => buildStaticArrayItemDefaults(config.fields),
    [config.fields],
  )

  const appendItem = React.useCallback(() => {
    append(
      resolveArrayAppendDefaults(
        config,
        staticItemDefaults,
        (getValues(fullName) as unknown[]) ?? [],
      ),
    )
  }, [append, config, fullName, getValues, staticItemDefaults])

  const appendItemWithDefaults = React.useCallback(
    (defaults: Record<string, unknown>) => {
      const payload = assertAppendPayload(defaults)
      const newIndex = fields.length
      append(payload)

      if (collapsible && !defaultCollapsed) {
        addValidationSessionExpandKeys(
          buildArrayAddMenuExpandKeys(fullName, newIndex, payload, itemCollapseKey),
        )
      }

      if (!defaultCollapsed) {
        scheduleArrayItemFocus(fullName, newIndex)
      }
    },
    [
      addValidationSessionExpandKeys,
      append,
      collapsible,
      defaultCollapsed,
      fields.length,
      fullName,
      itemCollapseKey,
    ],
  )

  const { control, setValue } = useFormContext()

  const appendAtPath = React.useCallback(
    (path: string, row: Record<string, unknown>) => {
      const mutators = getArrayFieldMutators(control, path)
      if (mutators) {
        mutators.append(row)
        return
      }
      const current = getValues(path)
      const next = Array.isArray(current) ? [...current, row] : [row]
      setValue(path, next, ARRAY_WRITE)
    },
    [control, getValues, setValue],
  )

  const addActionMenu = resolveArrayAddAction(config)?.menu
  const menuContextValues = useDependsOnValues(addActionMenu?.contextDependsOn ?? [], fullName)
  const resolvedMenuItems = React.useMemo(() => {
    if (!addActionMenu) return []
    return (
      addActionMenu.resolveItems?.(menuContextValues, watchedItems ?? []) ?? addActionMenu.items
    )
  }, [addActionMenu, menuContextValues, watchedItems])
  const resolvedMenuItemsRef = React.useRef(resolvedMenuItems)
  React.useLayoutEffect(() => {
    resolvedMenuItemsRef.current = resolvedMenuItems
  })

  const appendFromAddMenu = React.useCallback(
    (itemId: string) => {
      const menuItem = resolvedMenuItemsRef.current.find((item) => item.id === itemId)
      if (!menuItem || menuItem.disabled) return
      if (menuItem.select) {
        const rows = (getValues(fullName) as unknown[]) ?? []
        const qualifyPath = (path: string) =>
          resolveArrayAcquisitionPath(path, fullName, config.name)
        const row = menuItem.select({
          rows,
          getValues: (path) => getValues(qualifyPath(path)),
          append: (path, entry) => appendAtPath(qualifyPath(path), entry),
        })
        if (row) appendItemWithDefaults(row)
        return
      }

      appendItemWithDefaults(mergeArrayAddMenuDefaults(menuItem, staticItemDefaults, config.fields))
    },
    [
      appendAtPath,
      appendItemWithDefaults,
      config,
      config.fields,
      fullName,
      getValues,
      staticItemDefaults,
    ],
  )

  const addActionMenuItems = React.useMemo(() => {
    if (!addActionMenu) return []
    let presentation: ArrayAddMenuPresentationMap | undefined
    if (addActionMenu.presentationWhen) {
      presentation = addActionMenu.presentationWhen(menuContextValues, watchedItems ?? [])
    }
    return buildArrayAddMenuItems(
      { ...addActionMenu, items: resolvedMenuItems },
      watchedItems ?? [],
      { presentation },
    )
  }, [addActionMenu, menuContextValues, resolvedMenuItems, watchedItems])

  return { appendItem, appendItemWithDefaults, appendFromAddMenu, addActionMenuItems }
}
