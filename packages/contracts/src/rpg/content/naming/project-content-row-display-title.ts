import type { ResolvedDisplayName } from '../../primitives/identity/resolved-display-name'
import {
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
} from '../../primitives/identity/resolved-display-name'
import { MONSTER_ACTION_UNRESOLVED_REFERENCE } from '../../runtime/monster/resolve-monster-action-identity'

export function contentRowUnnamedTitle(itemNoun: string): string {
  return `Unnamed ${itemNoun}`
}

export type ProjectContentRowDisplayTitleInput = {
  identity: ResolvedDisplayName
  /** Canonical item noun label (for example `Action`, `Trait`). */
  itemNoun: string
}

const UNRESOLVED_LABEL_SOURCES = new Set<ResolvedDisplayName['source']>([
  'unresolved-preset',
  'unresolved-definition',
  'unresolved-family',
])

/**
 * Projects a content row display title from resolved identity — no master-detail editor state.
 * Used by MD list/detail, multiattack, dialogs, and selectors after consumer migration.
 */
export function projectContentRowDisplayTitle(input: ProjectContentRowDisplayTitleInput): string {
  const { identity, itemNoun } = input

  if (identity.source === 'unresolved-reference') {
    return MONSTER_ACTION_UNRESOLVED_REFERENCE
  }

  if (UNRESOLVED_LABEL_SOURCES.has(identity.source)) {
    return resolvedDisplayNameName(identity)
  }

  if (identity.source === 'pending-reference') {
    return ''
  }

  if (identity.source === 'incomplete') {
    return contentRowUnnamedTitle(itemNoun)
  }

  const name = resolvedDisplayNameName(identity).trim()
  const defaultName = resolvedDisplayNameDefaultName(identity).trim()

  if (name) return name
  if (defaultName) return defaultName
  return contentRowUnnamedTitle(itemNoun)
}
