import type {
  ContentCustomizationSummary,
  OverlayChangeCounts,
  OverlayChangeEntry,
  OverlayChangeSet,
  StoredPatchPresence,
} from './types'

export function emptyOverlayChangeCounts(): OverlayChangeCounts {
  return {
    changedValueCount: 0,
    changedItemCount: 0,
    reorderedListCount: 0,
    addedItemCount: 0,
    removedItemCount: 0,
    totalCount: 0,
  }
}

export function summarizeOverlayChangeEntries(
  entries: readonly OverlayChangeEntry[],
): OverlayChangeCounts {
  const counts = emptyOverlayChangeCounts()
  for (const entry of entries) {
    if (entry.unit === 'value' && entry.kind === 'changed') {
      counts.changedValueCount += 1
    } else if (entry.unit === 'row' && entry.kind === 'changed') {
      counts.changedItemCount += 1
    } else if (entry.unit === 'order') {
      counts.reorderedListCount += 1
    } else if (entry.unit === 'row' && entry.kind === 'added') {
      counts.addedItemCount += 1
    } else if (entry.unit === 'row' && entry.kind === 'removed') {
      counts.removedItemCount += 1
    }
  }
  counts.totalCount =
    counts.changedValueCount +
    counts.changedItemCount +
    counts.reorderedListCount +
    counts.addedItemCount +
    counts.removedItemCount
  return counts
}

export function summarizeOverlayChanges(
  changeSet: Pick<OverlayChangeSet, 'entries'>,
): OverlayChangeCounts {
  return summarizeOverlayChangeEntries(changeSet.entries)
}

export function hasOverlayReadDiagnostics(
  diagnostics: OverlayChangeSet['diagnostics'] | undefined,
): boolean {
  if (!diagnostics) return false
  return diagnostics.identityConflicts.length > 0 || diagnostics.orphanedSeedOverrides.length > 0
}

export function unpatchedContentCustomizationSummary(): ContentCustomizationSummary {
  return {
    state: 'unmodified',
    storedPatch: 'none',
    hasDiagnostics: false,
    counts: emptyOverlayChangeCounts(),
    overlayVersion: null,
  }
}

export function buildCustomizationSummary(input: {
  entries: readonly OverlayChangeEntry[]
  diagnostics: OverlayChangeSet['diagnostics']
  storedPatch: StoredPatchPresence
  unresolved?: boolean
  overlayVersion?: string | null
}): ContentCustomizationSummary {
  if (input.unresolved) {
    return {
      state: 'unresolved',
      storedPatch: input.storedPatch,
      hasDiagnostics: hasOverlayReadDiagnostics(input.diagnostics),
      counts: null,
      overlayVersion: input.overlayVersion ?? null,
    }
  }
  const counts = summarizeOverlayChangeEntries(input.entries)
  return {
    state: counts.totalCount > 0 ? 'modified' : 'unmodified',
    storedPatch: input.storedPatch,
    hasDiagnostics: hasOverlayReadDiagnostics(input.diagnostics),
    counts,
    overlayVersion: input.overlayVersion ?? null,
  }
}
