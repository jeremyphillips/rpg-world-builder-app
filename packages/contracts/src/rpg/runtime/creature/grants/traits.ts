import type { ContentGrant, GrantGroups } from '../../../content/lib/grants'
import {
  expandGrantOccurrences,
  grantOccurrencesToLegacyRows,
  type GrantOccurrenceHost,
  type GrantOccurrenceKey,
  type GrantExpansionAssignment,
} from './occurrences'

// ---------------------------------------------------------------------------
// Expands species and monster trait rows into grant occurrences. Template
// mechanics come from the registry. Each assignment yields distinct keys.
// ---------------------------------------------------------------------------

/**
 * Trait-shaped row. Class features include kinds such as `subclass-choice`
 * that are not content traits; those still contribute `grantGroups`.
 */
export type CreatureTraitRow = {
  kind: string
  id: string
  name?: string
  available?: boolean
  grantGroups?: GrantGroups
  templateId?: string
  config?: unknown
}

export type CreatureTraitAssignment<TSource> = {
  trait: CreatureTraitRow
  source: TSource
  /** Level used when a grant group has no unlock. Species traits use 1. */
  parentLevel?: number
  occurrenceContext?: {
    host: GrantOccurrenceHost
    ownerId: string
    assignmentId?: string
    unlockAxis?: 'character' | 'owning-class'
  }
}

export type ResolvedCreatureTraitGrant<TSource> = {
  grant: ContentGrant
  sources: TSource[]
  unlockLevel: number
  templateId?: string
  occurrenceKey: GrantOccurrenceKey
}

function assignmentOwnerId<TSource>(source: TSource): string {
  if (typeof source === 'string') return source
  if (source && typeof source === 'object' && 'id' in source) {
    const id = (source as { id?: unknown }).id
    if (typeof id === 'string') return id
  }
  return 'unknown'
}

function toExpansionAssignment<TSource>(
  assignment: CreatureTraitAssignment<TSource>,
): GrantExpansionAssignment<TSource> {
  const context = assignment.occurrenceContext
  return {
    trait: assignment.trait,
    source: assignment.source,
    host: context?.host ?? 'catalogInspection',
    ownerId: context?.ownerId ?? assignmentOwnerId(assignment.source),
    assignmentId: context?.assignmentId ?? assignment.trait.id,
    parentLevel: assignment.parentLevel,
    unlockAxis: context?.unlockAxis,
  }
}

/**
 * Expands available trait rows into grant occurrences without first-wins merge.
 * Unavailable rows are dropped unless callers use occurrence expansion directly.
 */
export function resolveCreatureTraitGrants<TSource>(
  assignments: readonly CreatureTraitAssignment<TSource>[],
): ResolvedCreatureTraitGrant<TSource>[] {
  return grantOccurrencesToLegacyRows(
    expandGrantOccurrences(assignments.map(toExpansionAssignment)),
  )
}
