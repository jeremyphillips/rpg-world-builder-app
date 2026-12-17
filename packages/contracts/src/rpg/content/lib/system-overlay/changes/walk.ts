import type { HomebrewAddition } from '../stored'
import type { StoredCollection } from '../stored'
import { canonicalIdentityOrder, ordersEqual, readIdentityId, seedIdentityIds } from '../order'
import type { OverlayPolicyNode, OverlayPresence } from '../policy'
import { overlayPathToFormFieldPath } from '../overlay-form-path'
import { type ObjectOverlaySlice, overlayPolicyForRow, overlayTouchesField } from '../resolve-core'
import { overlayValueEqual } from '../value-equal'
import type { OverlayChangeSink } from './sinks'
import { createFieldChangeCollector } from './sinks'
import type { OverlayFieldChange, WalkTouchedOption } from './types'

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function fieldValue(record: Record<string, unknown>, key: string): unknown {
  return hasOwn(record, key) ? record[key] : undefined
}

function storedCollectionAt(
  collections: Record<string, StoredCollection> | undefined,
  fieldPath: string,
  fieldKey: string,
): StoredCollection | undefined {
  return collections?.[fieldPath] ?? collections?.[fieldKey]
}

function overlaySliceFromTouched(
  touched: WalkTouchedOption['touched'],
): ObjectOverlaySlice | 'all' {
  if (touched === 'all') return 'all'
  return {
    set: touched.set,
    clear: touched.clear,
    restore: touched.restore,
    collections: touched.collections,
  }
}

function childOverlaySlice(parent: ObjectOverlaySlice, fieldKey: string): ObjectOverlaySlice {
  const childPrefix = `${fieldKey}.`
  const childCollections: Record<string, StoredCollection> = {}
  if (parent.collections) {
    for (const [path, value] of Object.entries(parent.collections)) {
      if (path === fieldKey) {
        childCollections[path] = value
        continue
      }
      if (path.startsWith(childPrefix)) {
        childCollections[path.slice(childPrefix.length)] = value
      }
    }
  }
  const parentSet = parent.set?.[fieldKey]
  const childSet =
    typeof parentSet === 'object' && parentSet !== null && !Array.isArray(parentSet)
      ? (parentSet as Record<string, unknown>)
      : undefined
  return {
    set: childSet,
    clear: undefined,
    restore: undefined,
    collections: Object.keys(childCollections).length > 0 ? childCollections : undefined,
  }
}

function shouldWalkField(
  slice: ObjectOverlaySlice | 'all',
  key: string,
  fieldPath: string,
  storedCollection: StoredCollection | undefined,
): boolean {
  if (slice === 'all') return true
  return overlayTouchesField(slice, key, fieldPath, storedCollection)
}

function formPath(walkerPath: string): string {
  return overlayPathToFormFieldPath(walkerPath)
}

function unionDiscriminator(policy: OverlayPolicyNode): string | undefined {
  return policy.kind === 'union' ? policy.branches[0]?.discriminator : undefined
}

function assertSeedRowsIdentifiable(seedRows: readonly unknown[], idKey: 'id' | 'entryId'): void {
  for (const row of seedRows) {
    if (!readIdentityId(row, idKey)) {
      throw new Error('Seed identity row is missing a usable id')
    }
  }
}

function indexRowsById(
  rows: readonly unknown[],
  idKey: 'id' | 'entryId',
): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>()
  for (const row of rows) {
    const record = asRecord(row)
    const id = readIdentityId(record, idKey)
    if (id) map.set(id, record)
  }
  return map
}

function valuesDiffer(
  seedValue: unknown,
  effectiveValue: unknown,
  presence: OverlayPresence,
): boolean {
  if (presence === 'nullable' || presence === 'nullish') {
    return !overlayValueEqual(seedValue, effectiveValue)
  }
  return !overlayValueEqual(
    seedValue === undefined ? undefined : seedValue,
    effectiveValue === undefined ? undefined : effectiveValue,
  )
}

function emitValueChange(
  sink: OverlayChangeSink,
  path: string,
  seedValue: unknown,
  campaignValue: unknown,
): void {
  sink.valueChanged({
    path: formPath(path),
    kind: 'changed',
    unit: 'value',
    seedValue,
    campaignValue,
  })
}

function walkUnionField(
  seedValue: unknown,
  effectiveValue: unknown,
  policy: Extract<OverlayPolicyNode, { kind: 'union' }>,
  path: string,
  sink: OverlayChangeSink,
): void {
  void policy
  if (overlayValueEqual(seedValue, effectiveValue)) return
  const effectiveRecord = asRecord(effectiveValue)
  if (!overlayPolicyForRow(effectiveRecord, policy)) {
    throw new Error(`No overlay union branch matches effective value at ${path}`)
  }
  emitValueChange(sink, path, seedValue, effectiveValue)
}

function walkScalarOrAtomic(
  seedValue: unknown,
  effectiveValue: unknown,
  policy: Extract<OverlayPolicyNode, { kind: 'scalar' | 'atomic' }>,
  path: string,
  sink: OverlayChangeSink,
): void {
  if (valuesDiffer(seedValue, effectiveValue, policy.presence)) {
    emitValueChange(sink, path, seedValue, effectiveValue)
  }
}

function walkValueList(
  seedValue: unknown,
  effectiveValue: unknown,
  policy: Extract<OverlayPolicyNode, { kind: 'value-list' }>,
  path: string,
  sink: OverlayChangeSink,
): void {
  if (valuesDiffer(seedValue, effectiveValue, policy.presence)) {
    emitValueChange(sink, path, seedValue, effectiveValue)
  }
}

function walkIdentityCollection(
  seedValue: unknown,
  effectiveValue: unknown,
  seedCatalogValue: unknown,
  policy: Extract<OverlayPolicyNode, { kind: 'identity' }>,
  path: string,
  sink: OverlayChangeSink,
): void {
  const seedRows = asArray(seedValue)
  const effectiveRows = asArray(effectiveValue)
  const catalogRows = asArray(seedCatalogValue)
  assertSeedRowsIdentifiable(catalogRows, policy.idKey)
  assertSeedRowsIdentifiable(seedRows, policy.idKey)

  const seedIds = new Set(seedIdentityIds(catalogRows, policy.idKey))
  const seedById = indexRowsById(seedRows, policy.idKey)
  const effectiveById = indexRowsById(effectiveRows, policy.idKey)

  for (const id of seedIds) {
    if (!effectiveById.has(id)) {
      sink.rowChanged({
        path: formPath(path),
        kind: 'removed',
        unit: 'row',
        rowId: id,
        idKey: policy.idKey,
      })
    }
  }

  for (const [id, effectiveRow] of effectiveById) {
    if (!seedIds.has(id)) {
      sink.rowChanged({
        path: formPath(path),
        kind: 'added',
        unit: 'row',
        rowId: id,
        idKey: policy.idKey,
      })
      continue
    }

    const seedRow = seedById.get(id) ?? indexRowsById(catalogRows, policy.idKey).get(id)
    if (!seedRow) continue
    if (overlayValueEqual(seedRow, effectiveRow)) continue

    const rowPolicy = overlayPolicyForRow(effectiveRow, policy.row) ?? policy.row
    const { fieldChanges, rowReplaced } = diffSeedRowFieldChanges(
      seedRow,
      effectiveRow,
      rowPolicy,
      path,
    )

    sink.rowChanged({
      path: formPath(path),
      kind: 'changed',
      unit: 'row',
      rowId: id,
      idKey: policy.idKey,
      fieldChanges: fieldChanges.length > 0 ? fieldChanges : undefined,
      rowReplaced,
    })
  }

  if (policy.order === 'authored') {
    const removedIds = new Set<string>()
    for (const id of seedIds) {
      if (!effectiveById.has(id)) removedIds.add(id)
    }
    const additions: HomebrewAddition[] = []
    for (const [id] of effectiveById) {
      if (!seedIds.has(id)) {
        additions.push({
          origin: 'homebrew',
          id,
          row: effectiveById.get(id) ?? {},
        })
      }
    }
    const canonical = canonicalIdentityOrder(catalogRows, additions, removedIds, policy.idKey)
    const campaignOrder = effectiveRows
      .map((row) => readIdentityId(row, policy.idKey))
      .filter((id): id is string => Boolean(id))
    if (!ordersEqual(campaignOrder, canonical)) {
      sink.orderChanged({
        path: formPath(path),
        kind: 'changed',
        unit: 'order',
        seedOrder: canonical,
        campaignOrder,
      })
    }
  }
}

function diffSeedRowFieldChanges(
  seedRow: Record<string, unknown>,
  effectiveRow: Record<string, unknown>,
  rowPolicy: OverlayPolicyNode,
  rowCollectionPath: string,
): { fieldChanges: OverlayFieldChange[]; rowReplaced?: boolean } {
  const { sink, fieldChanges } = createFieldChangeCollector()
  const activePolicy = overlayPolicyForRow(effectiveRow, rowPolicy) ?? rowPolicy
  const discriminator = unionDiscriminator(rowPolicy)
  const rowReplaced = Boolean(
    discriminator &&
    fieldValue(seedRow, discriminator) !== fieldValue(effectiveRow, discriminator) &&
    fieldValue(seedRow, discriminator) !== undefined,
  )

  if (rowReplaced) {
    return { fieldChanges: [], rowReplaced: true }
  }

  if (activePolicy.kind === 'deep') {
    walkDeepObject(seedRow, effectiveRow, seedRow, activePolicy, rowCollectionPath, 'all', {
      valueChanged(entry) {
        sink.fieldChange({
          path: relativeRowPath(rowCollectionPath, entry.path),
          kind: 'changed',
          seedValue: entry.seedValue,
          campaignValue: entry.campaignValue,
        })
      },
      rowChanged(entry) {
        sink.fieldChange({
          path: relativeRowPath(rowCollectionPath, entry.path),
          kind: entry.kind,
          rowId: entry.rowId,
          fieldChanges: entry.fieldChanges,
          rowReplaced: entry.rowReplaced,
        })
      },
      orderChanged(entry) {
        sink.fieldChange({
          path: relativeRowPath(rowCollectionPath, entry.path),
          kind: 'changed',
          seedValue: entry.seedOrder,
          campaignValue: entry.campaignOrder,
        })
      },
    })
    return { fieldChanges, rowReplaced: undefined }
  }

  if (!overlayValueEqual(seedRow, effectiveRow)) {
    fieldChanges.push({
      path: '',
      kind: 'changed',
      seedValue: seedRow,
      campaignValue: effectiveRow,
    })
  }
  return { fieldChanges, rowReplaced: undefined }
}

function relativeRowPath(rowCollectionPath: string, nestedPath: string): string {
  const form = formPath(rowCollectionPath)
  if (!nestedPath) return ''
  if (!form) return nestedPath
  if (nestedPath.startsWith(form)) {
    const rest = nestedPath.slice(form.length)
    return rest.startsWith('.') ? rest.slice(1) : rest
  }
  return nestedPath
}

function walkDeepObject(
  seedObject: Record<string, unknown>,
  effectiveObject: Record<string, unknown>,
  catalogSeedObject: Record<string, unknown>,
  policy: Extract<OverlayPolicyNode, { kind: 'deep' }>,
  pathPrefix: string,
  slice: ObjectOverlaySlice | 'all',
  sink: OverlayChangeSink,
): void {
  for (const [key, node] of Object.entries(policy.fields)) {
    const fieldPath = pathPrefix ? `${pathPrefix}.${key}` : key
    const storedCollection =
      slice === 'all' ? undefined : storedCollectionAt(slice.collections, fieldPath, key)

    if (!shouldWalkField(slice, key, fieldPath, storedCollection)) {
      continue
    }

    const seedValue = fieldValue(catalogSeedObject, key)
    const leftValue = fieldValue(seedObject, key)
    const rightValue = fieldValue(effectiveObject, key)

    if (node.kind === 'deep') {
      const childSlice = slice === 'all' ? 'all' : childOverlaySlice(slice, key)
      walkDeepObject(
        asRecord(leftValue),
        asRecord(rightValue),
        asRecord(seedValue),
        node,
        fieldPath,
        childSlice,
        sink,
      )
      continue
    }

    if (node.kind === 'identity') {
      walkIdentityCollection(leftValue, rightValue, seedValue, node, fieldPath, sink)
      continue
    }

    if (node.kind === 'value-list') {
      walkValueList(leftValue, rightValue, node, fieldPath, sink)
      continue
    }

    if (node.kind === 'union') {
      walkUnionField(leftValue, rightValue, node, fieldPath, sink)
      continue
    }

    if (node.kind === 'scalar' || node.kind === 'atomic') {
      walkScalarOrAtomic(leftValue, rightValue, node, fieldPath, sink)
    }
  }
}

function activeRootPolicy(
  seed: Record<string, unknown>,
  effective: Record<string, unknown>,
  policy: OverlayPolicyNode,
): Extract<OverlayPolicyNode, { kind: 'deep' }> {
  const active = overlayPolicyForRow(effective, policy) ?? overlayPolicyForRow(seed, policy)
  if (!active || active.kind !== 'deep') {
    throw new Error('Root overlay policy must resolve to a deep object')
  }
  return active
}

/** Walk seed versus effective bodies; sole comparison implementation for overlay changes. */
export function walkOverlayChanges(
  seed: Record<string, unknown>,
  effective: Record<string, unknown>,
  policy: OverlayPolicyNode,
  sink: OverlayChangeSink,
  options: WalkTouchedOption,
): void {
  const slice = overlaySliceFromTouched(options.touched)
  const activePolicy = activeRootPolicy(seed, effective, policy)
  walkDeepObject(seed, effective, seed, activePolicy, '', slice, sink)
}
