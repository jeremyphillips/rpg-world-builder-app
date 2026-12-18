import { parseStoredOverlayInput } from './legacy'
import type { StoredCollection, StoredIdentityCollection, StoredOverlay } from './stored'

function readAdditionId(value: unknown): string | null {
  if (value === null || typeof value !== 'object') return null
  const record = value as { id?: unknown; entryId?: unknown }
  const candidate = record.id ?? record.entryId
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : null
}

function walkNestedStoredCollections(node: unknown, sink: Set<string>): void {
  if (node === null || typeof node !== 'object') return
  const record = node as { collections?: Record<string, StoredCollection> }
  if (!record.collections) return
  for (const nested of Object.values(record.collections)) {
    walkStoredCollection(nested, sink)
  }
}

function collectFromIdentityCollection(
  collection: StoredIdentityCollection,
  sink: Set<string>,
): void {
  for (const addition of collection.additions) {
    sink.add(addition.id)
    walkNestedStoredCollections(addition, sink)
    walkNestedStoredCollections(addition.row, sink)
  }
  for (const override of collection.overrides) {
    if ('collections' in override && override.collections) {
      for (const nested of Object.values(override.collections)) {
        walkStoredCollection(nested, sink)
      }
    }
  }
}

function walkStoredCollection(collection: StoredCollection, sink: Set<string>): void {
  if (collection.kind === 'identity') {
    collectFromIdentityCollection(collection, sink)
  }
}

function walkParsedOverlayForAdditionIds(overlay: StoredOverlay, sink: Set<string>): void {
  if (!overlay.collections) return
  for (const collection of Object.values(overlay.collections)) {
    walkStoredCollection(collection, sink)
  }
}

function tolerantScanAdditionIds(patch: unknown, sink: Set<string>): void {
  if (patch === null || typeof patch !== 'object') return

  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item)
      return
    }
    if (node === null || typeof node !== 'object') return
    const record = node as Record<string, unknown>
    if (Array.isArray(record.additions)) {
      for (const addition of record.additions) {
        const id = readAdditionId(addition)
        if (id) sink.add(id)
      }
    }
    for (const value of Object.values(record)) {
      visit(value)
    }
  }

  visit(patch)
}

/** DM-added overlay row ids relevant to reset blockers (exclusions applied separately). */
export function resolveOverlayResetCandidateIds(input: {
  patch: unknown
  excludeIds?: readonly string[]
}): readonly string[] {
  const sink = new Set<string>()
  const parsed = parseStoredOverlayInput(input.patch ?? null)
  if (parsed.ok && parsed.overlay) {
    walkParsedOverlayForAdditionIds(parsed.overlay, sink)
  } else if (input.patch !== undefined && input.patch !== null) {
    tolerantScanAdditionIds(input.patch, sink)
  }

  const excluded = new Set(input.excludeIds ?? [])
  return [...sink].filter((id) => !excluded.has(id))
}
