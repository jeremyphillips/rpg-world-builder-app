import type {
  OverlayChangeCounts,
  OverlayChangeEntry,
  OverlayFieldChange,
  OverlayOrderChangeEntry,
  OverlayRowChangeEntry,
  OverlayValueChangeEntry,
} from './types'
import { accumulateOverlayChangeCount, emptyOverlayChangeCounts } from './summarize'

export type OverlayChangeSink = {
  valueChanged(entry: Omit<OverlayValueChangeEntry, 'key'> & { key?: string }): void
  rowChanged(entry: Omit<OverlayRowChangeEntry, 'key'> & { key?: string }): void
  orderChanged(entry: Omit<OverlayOrderChangeEntry, 'key'> & { key?: string }): void
}

export function entryKeyForPath(path: string, suffix?: string): string {
  return suffix ? `${path}#${suffix}` : path
}

export function createCollectingSink(): {
  sink: OverlayChangeSink
  entries: OverlayChangeEntry[]
} {
  const entries: OverlayChangeEntry[] = []
  const keys = new Set<string>()

  const track = (key: string, entry: OverlayChangeEntry) => {
    if (keys.has(key)) {
      throw new Error(`Duplicate overlay change key: ${key}`)
    }
    keys.add(key)
    entries.push(entry)
  }

  const sink: OverlayChangeSink = {
    valueChanged(entry) {
      const key = entry.key ?? entryKeyForPath(entry.path)
      track(key, { ...entry, key } as OverlayValueChangeEntry)
    },
    rowChanged(entry) {
      const key = entry.key ?? entryKeyForPath(entry.path, entry.rowId)
      track(key, { ...entry, key } as OverlayRowChangeEntry)
    },
    orderChanged(entry) {
      const key = entry.key ?? entryKeyForPath(entry.path, 'order')
      track(key, { ...entry, key } as OverlayOrderChangeEntry)
    },
  }

  return { sink, entries }
}

export function createCountingSink(): {
  sink: OverlayChangeSink
  counts: () => OverlayChangeCounts
} {
  const counts = emptyOverlayChangeCounts()

  const sink: OverlayChangeSink = {
    valueChanged(entry) {
      accumulateOverlayChangeCount(counts, {
        ...entry,
        key: entry.key ?? entryKeyForPath(entry.path),
      } as OverlayChangeEntry)
    },
    rowChanged(entry) {
      accumulateOverlayChangeCount(counts, {
        ...entry,
        key: entry.key ?? entryKeyForPath(entry.path, entry.rowId),
      } as OverlayChangeEntry)
    },
    orderChanged(entry) {
      accumulateOverlayChangeCount(counts, {
        ...entry,
        key: entry.key ?? entryKeyForPath(entry.path, 'order'),
      } as OverlayChangeEntry)
    },
  }

  return {
    sink,
    counts: () => ({ ...counts }),
  }
}

export type OverlayFieldChangeSink = {
  fieldChange(change: OverlayFieldChange): void
}

export function createFieldChangeCollector(): {
  sink: OverlayFieldChangeSink
  fieldChanges: OverlayFieldChange[]
} {
  const fieldChanges: OverlayFieldChange[] = []
  return {
    sink: {
      fieldChange(change) {
        fieldChanges.push(change)
      },
    },
    fieldChanges,
  }
}

export { emptyOverlayChangeCounts }
