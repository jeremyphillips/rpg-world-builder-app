import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'

import { areFormValuesEqual, readFormValuePath, useOptionalFormSessionBaseline } from '@rpg/ui/form'

import {
  applyFieldIndexPermutation,
  computeNormalizedFieldOrder,
  type NormalizeFieldOrderOptions,
} from './master-detail-normalize-order'
import { isValidFieldArrayMove } from './master-detail-reorder'
import { repairStructuralFieldArrayRows } from './master-detail-structural-repair.lib'
import {
  markStructuralRepairGeneration,
  readStructuralRepairGeneration,
} from './master-detail-structural-repair-state.lib'
import {
  autoSelectFirstInvalid,
  findIndexByFieldId,
  resolveSelectedIndex,
  resolveSelectionAfterRemoval,
  rowHasError,
} from '../master-detail-selection'

export interface UseMasterDetailArrayResult {
  /** Field-array rows from RHF; each carries a stable `id` for React keys. */
  fields: Array<Record<'id', string>>
  /** Stable RHF field id for the selected row, or `null` when none. */
  selectedFieldId: string | null
  /** Currently selected row index derived from `selectedFieldId`, or `null` when empty. */
  selectedIndex: number | null
  select: (index: number) => void
  /** Appends a row built from `makeItemDefaults` and selects it by field id. */
  handleAdd: () => void
  /** Appends a caller-built row and selects it by field id. */
  appendRow: (row: Record<string, unknown>) => void
  /** Removes a row without the delete dialog and selects the next sibling. */
  removeAt: (index: number) => void
  /** Replaces field-array rows with caller-provided values (after external lifecycle writes). */
  replaceRows: (rows: Record<string, unknown>[]) => void
  /** Field id of the most recently appended row until consumed by the detail panel. */
  lastAddedFieldId: string | null
  /**
   * Consumes add intent for `fieldId` when it matches `lastAddedFieldId`.
   * No-ops for stale or mismatched ids.
   */
  acknowledgeAcquisition: (fieldId: string) => void
  /** Row index pending delete confirmation, or `null` when no dialog is open. */
  deleteIndex: number | null
  isUntouchedNewRow: (index: number) => boolean
  /** Removes an untouched insertion or opens the delete-confirmation flow. */
  requestRemove: (index: number) => void
  /** Dismisses the delete-confirmation flow without removing anything. */
  cancelRemove: () => void
  /** Removes the row pending confirmation and clamps the selection. */
  confirmRemove: () => void
  /** Whether the row at `index` has validation errors in the parent form. */
  hasRowError: (index: number) => boolean
  /** Selects the first row with validation errors for `name`, if any. */
  autoSelectFirstInvalid: () => void
  /** Moves a row from one index to another via `useFieldArray().move`. */
  move: (from: number, to: number) => void
  /** Moves a row up one position; no-op at the first row. */
  moveUp: (index: number) => void
  /** Moves a row down one position; no-op at the last row. */
  moveDown: (index: number) => void
  /**
   * Reorders the field array with a stable equal-key policy. Selection follows
   * the stable field id across moves.
   */
  normalizeOrder: (
    compareRows: (left: unknown, right: unknown) => number,
    options?: NormalizeFieldOrderOptions,
  ) => void
}

/** Ignore empty values registered by the editor when it first mounts. Keep explicit rows and scalar defaults. */
function authoredInsertionValue(value: unknown): unknown {
  if (value == null || value === '') return undefined
  if (Array.isArray(value)) {
    return value.length ? value.map(authoredInsertionValue) : undefined
  }
  if (typeof value !== 'object' || value instanceof Date) return value
  const entries = Object.entries(value)
    .map(([key, item]) => [key, authoredInsertionValue(item)] as const)
    .filter(([, item]) => item !== undefined)
  return entries.length ? Object.fromEntries(entries) : undefined
}

function readBaselineFieldArrayRows(
  sessionBaseline: unknown | undefined,
  defaultValues: unknown,
  name: string,
): unknown[] | undefined {
  const fromSession = sessionBaseline ? readFormValuePath(sessionBaseline, name) : undefined
  if (Array.isArray(fromSession)) return fromSession
  const fromDefaults = readFormValuePath(defaultValues, name)
  return Array.isArray(fromDefaults) ? fromDefaults : undefined
}

/**
 * Presentation-only master-detail state over a parent form field array. Binds
 * to the enclosing `FormProvider` via `useFieldArray`, so values, validation,
 * and global save are owned by the parent form — this hook only tracks which
 * row is selected and which is pending delete. Selection is keyed by stable
 * RHF field id so reordering never loses the active row.
 */
export function useMasterDetailArray(
  name: string,
  makeItemDefaults: () => Record<string, unknown>,
): UseMasterDetailArrayResult {
  const {
    control,
    getValues,
    formState: { errors, submitCount, defaultValues },
  } = useFormContext()
  const session = useOptionalFormSessionBaseline(control)
  const {
    fields,
    append,
    remove,
    move: fieldArrayMove,
    replace,
  } = useFieldArray({
    control,
    name,
  })

  const baselineGeneration = session?.generation ?? 0
  const pendingInsertions = useRef<Array<{ index: number; snapshot: Record<string, unknown> }>>([])
  const insertionSnapshots = useRef(
    new Map<
      string,
      {
        value: Record<string, unknown>
        generation: number
        defaultValues: unknown
      }
    >(),
  )

  useEffect(() => {
    const snapshots = insertionSnapshots.current
    const fieldIds = new Set(fields.map((field) => field.id))
    for (const [id, snapshot] of snapshots) {
      if (
        !fieldIds.has(id) ||
        snapshot.generation !== baselineGeneration ||
        snapshot.defaultValues !== defaultValues
      ) {
        snapshots.delete(id)
      }
    }
    for (const { index, snapshot } of pendingInsertions.current.splice(0)) {
      const field = fields[index]
      if (field) {
        snapshots.set(field.id, { value: snapshot, generation: baselineGeneration, defaultValues })
      }
    }
  }, [baselineGeneration, defaultValues, fields])

  const isUntouchedNewRow = useCallback(
    (index: number) => {
      const field = fields[index]
      const snapshot = field && insertionSnapshots.current.get(field.id)
      return Boolean(
        snapshot &&
        snapshot.generation === baselineGeneration &&
        snapshot.defaultValues === defaultValues &&
        areFormValuesEqual(
          authoredInsertionValue(snapshot.value),
          authoredInsertionValue(getValues(name + '.' + index)),
        ),
      )
    },
    [baselineGeneration, defaultValues, fields, getValues, name],
  )

  // Deep-fill missing row keys once per baseline generation (structural repair).
  useEffect(() => {
    const baselineRows = readBaselineFieldArrayRows(session?.baseline, defaultValues, name)
    if (!baselineRows || baselineRows.length === 0) return

    if (readStructuralRepairGeneration(control, name) === baselineGeneration) {
      return
    }

    const liveRows = getValues(name)
    if (!Array.isArray(liveRows) || liveRows.length !== baselineRows.length) {
      return
    }

    const repaired = repairStructuralFieldArrayRows(baselineRows, liveRows)
    markStructuralRepairGeneration(control, name, baselineGeneration)

    if (repaired === null) return

    replace(repaired as Record<string, unknown>[])
  }, [baselineGeneration, control, defaultValues, getValues, name, replace, session?.baseline])
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [pendingSelectIndex, setPendingSelectIndex] = useState<number | null>(null)
  const [consumedAddedFieldId, setConsumedAddedFieldId] = useState<string | null>(null)
  const [deleteFieldId, setDeleteFieldId] = useState<string | null>(null)
  const deleteIndex = findIndexByFieldId(fields, deleteFieldId)

  const selectedIndex = useMemo(() => {
    if (fields.length === 0) return null
    if (pendingSelectIndex !== null) {
      return resolveSelectedIndex(pendingSelectIndex, fields.length)
    }
    const byId = findIndexByFieldId(fields, selectedFieldId)
    if (byId !== null) return byId
    return resolveSelectedIndex(0, fields.length)
  }, [fields, pendingSelectIndex, selectedFieldId])

  const resolvedSelectedFieldId = useMemo(() => {
    if (selectedIndex === null) return null
    return fields[selectedIndex]?.id ?? null
  }, [fields, selectedIndex])

  const lastAddedFieldId = useMemo(() => {
    if (pendingSelectIndex === null || selectedIndex === null) return null
    const fieldId = fields[selectedIndex]?.id ?? null
    if (!fieldId || fieldId === consumedAddedFieldId) return null
    return fieldId
  }, [consumedAddedFieldId, fields, pendingSelectIndex, selectedIndex])

  const select = useCallback(
    (index: number) => {
      setPendingSelectIndex(null)
      const field = fields[index]
      if (field) setSelectedFieldId(field.id)
    },
    [fields],
  )

  const hasRowError = useCallback(
    (index: number) => rowHasError(errors, name, index),
    [errors, name],
  )

  const autoSelectFirstInvalidForField = useCallback(() => {
    autoSelectFirstInvalid(errors, name, fields, setSelectedFieldId)
  }, [errors, fields, name])

  useEffect(() => {
    if (submitCount === 0) return
    autoSelectFirstInvalid(errors, name, fields, setSelectedFieldId)
  }, [errors, fields, name, submitCount])

  const appendRow = useCallback(
    (row: Record<string, unknown>) => {
      const index = getValues(name)?.length ?? 0
      pendingInsertions.current.push({ index, snapshot: structuredClone(row) })
      setPendingSelectIndex(index)
      append(row)
    },
    [append, getValues, name],
  )

  const handleAdd = useCallback(() => appendRow(makeItemDefaults()), [appendRow, makeItemDefaults])

  const acknowledgeAcquisition = useCallback(
    (fieldId: string) => {
      if (!fieldId || fieldId !== lastAddedFieldId) return
      setConsumedAddedFieldId(fieldId)
      setPendingSelectIndex(null)
      if (resolvedSelectedFieldId) setSelectedFieldId(resolvedSelectedFieldId)
    },
    [lastAddedFieldId, resolvedSelectedFieldId],
  )

  const cancelRemove = useCallback(() => setDeleteFieldId(null), [])

  const selectFieldAfterRemoval = useCallback(
    (index: number) => {
      const removedFieldId = fields[index]?.id
      const nextSelectedId = removedFieldId
        ? resolveSelectionAfterRemoval(
            fields.map((field) => field.id),
            removedFieldId,
          )
        : null
      remove(index)
      setSelectedFieldId((current) => (current === removedFieldId ? nextSelectedId : current))
    },
    [fields, remove],
  )

  const confirmRemove = useCallback(() => {
    setDeleteFieldId(null)
    if (deleteIndex !== null) selectFieldAfterRemoval(deleteIndex)
  }, [deleteIndex, selectFieldAfterRemoval])

  const requestRemove = useCallback(
    (index: number) => {
      if (isUntouchedNewRow(index)) {
        setPendingSelectIndex(null)
        selectFieldAfterRemoval(index)
        return
      }
      setDeleteFieldId(fields[index]?.id ?? null)
    },
    [fields, isUntouchedNewRow, selectFieldAfterRemoval],
  )

  const removeAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= fields.length) return
      selectFieldAfterRemoval(index)
    },
    [fields.length, selectFieldAfterRemoval],
  )

  const replaceRows = useCallback(
    (rows: Record<string, unknown>[]) => {
      replace(rows)
      if (rows.length === 0) {
        setSelectedFieldId(null)
        setPendingSelectIndex(null)
      }
    },
    [replace],
  )

  const move = useCallback(
    (from: number, to: number) => {
      if (!isValidFieldArrayMove(from, to, fields.length)) return
      fieldArrayMove(from, to)
    },
    [fieldArrayMove, fields.length],
  )

  const normalizeOrder = useCallback(
    (
      compareRows: (left: unknown, right: unknown) => number,
      options?: NormalizeFieldOrderOptions,
    ) => {
      const values = getValues(name) as unknown[] | undefined
      if (!values || values.length <= 1) return

      const targetOrder = computeNormalizedFieldOrder(
        values.length,
        (leftIndex, rightIndex) => compareRows(values[leftIndex], values[rightIndex]),
        (index) => fields[index]?.id ?? String(index),
        options,
      )

      applyFieldIndexPermutation(fieldArrayMove, values.length, targetOrder)
    },
    [fieldArrayMove, fields, getValues, name],
  )

  const moveUp = useCallback(
    (index: number) => {
      if (index > 0) move(index, index - 1)
    },
    [move],
  )

  const moveDown = useCallback(
    (index: number) => {
      if (index < fields.length - 1) move(index, index + 1)
    },
    [fields.length, move],
  )

  return {
    fields,
    selectedFieldId: resolvedSelectedFieldId,
    selectedIndex,
    select,
    handleAdd,
    appendRow,
    removeAt,
    replaceRows,
    lastAddedFieldId,
    acknowledgeAcquisition,
    deleteIndex,
    isUntouchedNewRow,
    requestRemove,
    cancelRemove,
    confirmRemove,
    hasRowError,
    autoSelectFirstInvalid: autoSelectFirstInvalidForField,
    move,
    moveUp,
    moveDown,
    normalizeOrder,
  }
}
