import { isBodyRowAvailable } from '../../../content/lib/campaign-access/body-row-availability'
import type { ContentGrant } from '../../../content/lib/grants'
import { resolveGrantGroupsFromContent } from '../../../content/lib/grants'
import {
  readCreatureTraitTemplateConfig,
  type CreatureTraitGrantBody,
} from '../../../content/creature/traits/templates'
import type { CreatureTraitRow } from './traits'

// ---------------------------------------------------------------------------
// Unaggregated grant occurrence expansion. Each legal source row becomes its
// own occurrence keyed by host, owner, assignment, and grant row / template slot.
// Domain reducers own merge and rank — not this layer.
// ---------------------------------------------------------------------------

export type GrantOccurrenceHost =
  | 'monsterTrait'
  | 'speciesTrait'
  | 'heritageOption'
  | 'classFeature'
  | 'catalogInspection'

export type GrantOccurrenceIdentity = {
  host: GrantOccurrenceHost
  ownerId: string
  assignmentId: string
  grantRowId: string
}

export type GrantOccurrenceKey = string & { readonly __brand: 'GrantOccurrenceKey' }

const OCCURRENCE_KEY_SEP = '\u001f'

export function serializeGrantOccurrenceKey(identity: GrantOccurrenceIdentity): GrantOccurrenceKey {
  const raw = [identity.host, identity.ownerId, identity.assignmentId, identity.grantRowId].join(
    OCCURRENCE_KEY_SEP,
  )
  return raw as GrantOccurrenceKey
}

export function parseGrantOccurrenceKey(key: GrantOccurrenceKey): GrantOccurrenceIdentity {
  const [host, ownerId, assignmentId, grantRowId] = key.split(OCCURRENCE_KEY_SEP)
  return {
    host: host as GrantOccurrenceHost,
    ownerId: ownerId ?? '',
    assignmentId: assignmentId ?? '',
    grantRowId: grantRowId ?? '',
  }
}

export type GrantUnlockContext = {
  level: number
  parentLevel: number
  axis: 'character' | 'owning-class'
}

export type GrantOccurrence<TSource> = {
  key: GrantOccurrenceKey
  identity: GrantOccurrenceIdentity
  grant: ContentGrant
  /** Original creature trait template definition id when projected from a template. */
  templateId?: string
  templateSlotIndex?: number
  source: TSource
  unlock: GrantUnlockContext
}

export type GrantExpansionAssignment<TSource> = {
  trait: CreatureTraitRow
  source: TSource
  host: GrantOccurrenceHost
  ownerId: string
  assignmentId?: string
  parentLevel?: number
  unlockAxis?: GrantUnlockContext['axis']
}

export type GrantExpansionFilter = {
  /** When set, drop occurrences whose unlock level exceeds this character level. */
  characterLevel?: number
  /** When true (default), skip trait rows marked unavailable. */
  respectRowAvailability?: boolean
}

function templateEffectId(templateId: string, index: number): string {
  return index === 0 ? `${templateId}-effect` : `${templateId}-effect-${index + 1}`
}

function grantFromTemplateBody(
  templateId: string,
  index: number,
  body: CreatureTraitGrantBody,
): ContentGrant {
  return { id: templateEffectId(templateId, index), ...body }
}

function grantsFromTrait<TSource>(
  assignment: GrantExpansionAssignment<TSource>,
): Omit<GrantOccurrence<TSource>, 'key'>[] {
  const parentLevel = assignment.parentLevel ?? 1
  const assignmentId = assignment.assignmentId ?? assignment.trait.id
  const unlockAxis = assignment.unlockAxis ?? 'character'
  const { trait, source, host, ownerId } = assignment

  if (trait.kind === 'template') {
    const templateId = trait.templateId
    if (!templateId) return []
    const read = readCreatureTraitTemplateConfig(templateId, trait.config)
    if (!read) return []

    return read.template.resolveGrants(read.config).map((body, index) => {
      const grant = grantFromTemplateBody(templateId, index, body)
      const identity: GrantOccurrenceIdentity = {
        host,
        ownerId,
        assignmentId,
        grantRowId: grant.id,
      }
      return {
        identity,
        grant,
        templateId,
        templateSlotIndex: index,
        source,
        unlock: { level: parentLevel, parentLevel, axis: unlockAxis },
      }
    })
  }

  return resolveGrantGroupsFromContent(trait).flatMap((group) => {
    const unlockLevel = group.unlock?.level ?? parentLevel
    return group.grants.map((grant) => {
      const identity: GrantOccurrenceIdentity = {
        host,
        ownerId,
        assignmentId,
        grantRowId: grant.id,
      }
      return {
        identity,
        grant,
        source,
        unlock: { level: unlockLevel, parentLevel, axis: unlockAxis },
      }
    })
  })
}

/** Expands trait assignments into unmerged grant occurrences with stable keys. */
export function expandGrantOccurrences<TSource>(
  assignments: readonly GrantExpansionAssignment<TSource>[],
  filter: GrantExpansionFilter = {},
): GrantOccurrence<TSource>[] {
  const respectAvailability = filter.respectRowAvailability ?? true
  const occurrences: GrantOccurrence<TSource>[] = []

  for (const assignment of assignments) {
    if (respectAvailability && !isBodyRowAvailable(assignment.trait)) continue

    for (const pending of grantsFromTrait(assignment)) {
      if (filter.characterLevel !== undefined && pending.unlock.level > filter.characterLevel) {
        continue
      }
      const key = serializeGrantOccurrenceKey(pending.identity)
      occurrences.push({ ...pending, key })
    }
  }

  return occurrences
}

/** Convenience for catalog/stat paths that only have trait rows and source ids. */
export function expandTraitRowsToOccurrences<TSource extends string>(
  traits: readonly CreatureTraitRow[],
  options?: {
    host?: GrantOccurrenceHost
    ownerId?: string
    parentLevel?: number
    filter?: GrantExpansionFilter
    sourceId?: (trait: CreatureTraitRow) => TSource
  },
): GrantOccurrence<TSource>[] {
  const host = options?.host ?? 'catalogInspection'
  const ownerId = options?.ownerId ?? 'catalog'
  const sourceId = options?.sourceId ?? ((trait) => trait.id as TSource)

  return expandGrantOccurrences(
    traits.map((trait) => ({
      trait,
      source: sourceId(trait),
      host,
      ownerId,
      assignmentId: trait.id,
      parentLevel: options?.parentLevel ?? 1,
    })),
    options?.filter,
  )
}

export type LegacyResolvedCreatureTraitGrant<TSource> = {
  grant: ContentGrant
  sources: TSource[]
  unlockLevel: number
  templateId?: string
  occurrenceKey: GrantOccurrenceKey
}

/** Maps occurrences to the legacy resolver row shape (one source per occurrence). */
export function grantOccurrencesToLegacyRows<TSource>(
  occurrences: readonly GrantOccurrence<TSource>[],
): LegacyResolvedCreatureTraitGrant<TSource>[] {
  return occurrences.map((occurrence) => ({
    grant: occurrence.grant,
    sources: [occurrence.source],
    unlockLevel: occurrence.unlock.level,
    ...(occurrence.templateId ? { templateId: occurrence.templateId } : {}),
    occurrenceKey: occurrence.key,
  }))
}
