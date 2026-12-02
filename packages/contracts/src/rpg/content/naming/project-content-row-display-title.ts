import type {
  DisplayNameSource,
  ResolvedDisplayName,
} from '../../primitives/identity/resolved-display-name'

const UNRESOLVED_SOURCES = new Set<DisplayNameSource>([
  'unresolved-reference',
  'unresolved-preset',
  'unresolved-definition',
])

export function contentRowUnnamedTitle(itemNoun: string): string {
  return `Unnamed ${itemNoun}`
}

export type ProjectContentRowDisplayTitleInput = {
  identity: ResolvedDisplayName
  /** Canonical item noun label (for example `Action`, `Trait`). */
  itemNoun: string
}

/**
 * Projects a content row display title from resolved identity — no master-detail editor state.
 * Used by MD list/detail, multiattack, dialogs, and selectors after consumer migration.
 */
export function projectContentRowDisplayTitle(input: ProjectContentRowDisplayTitleInput): string {
  const { identity, itemNoun } = input

  if (UNRESOLVED_SOURCES.has(identity.source)) {
    return identity.name
  }

  if (identity.identityStatus.status === 'pending-reference') {
    return identity.name
  }

  const name = identity.name.trim()
  const defaultName = identity.defaultName.trim()

  if (identity.source === 'incomplete') {
    if (!name && !defaultName) {
      return contentRowUnnamedTitle(itemNoun)
    }
    return name || defaultName
  }

  if (name) return name
  if (defaultName) return defaultName
  return contentRowUnnamedTitle(itemNoun)
}
