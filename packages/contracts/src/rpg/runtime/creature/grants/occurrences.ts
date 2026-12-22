import { isBodyRowAvailable } from '../../../content/lib/campaign-access/body-row-availability'
import {
  isClassFeatureKind,
  type ClassBodyFeature,
  type ClassFeature,
} from '../../../content/classes/class'
import { resolveClassFeatureGrantGroups } from '../../../content/classes/features/resolve-class-feature-grant-groups'
import type { ContentGrant, GrantGroup, GrantUnlock } from '../../../content/lib/grants'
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
  | 'subclassFeature'
  | 'catalogInspection'

export type GrantOccurrenceIdentity = {
  host: GrantOccurrenceHost
  ownerId: string
  assignmentId: string
  grantRowId: string
  pickIndex?: number
}

export type GrantOccurrenceKey = string & { readonly __brand: 'GrantOccurrenceKey' }

const OCCURRENCE_KEY_SEP = '\u001f'

export function serializeGrantOccurrenceKey(identity: GrantOccurrenceIdentity): GrantOccurrenceKey {
  const segments = [identity.host, identity.ownerId, identity.assignmentId, identity.grantRowId]
  if (identity.pickIndex !== undefined) {
    segments.push(String(identity.pickIndex))
  }
  const raw = segments.join(OCCURRENCE_KEY_SEP)
  return raw as GrantOccurrenceKey
}

export function serializeGrantOccurrencePickKey(
  identity: GrantOccurrenceIdentity,
  pickIndex?: number,
): string {
  return serializeGrantOccurrenceKey(
    pickIndex !== undefined ? { ...identity, pickIndex } : identity,
  )
}

function resolveGrantGroupsForTrait(
  trait: CreatureTraitRow,
  parentUnlock?: GrantUnlock,
): GrantGroup[] {
  if (isClassFeatureKind(trait.kind)) {
    return resolveClassFeatureGrantGroups(trait as ClassFeature | ClassBodyFeature).map(
      (group) => ({
        ...group,
        grants: [...group.grants],
      }),
    )
  }
  return resolveGrantGroupsFromContent(trait, parentUnlock)
}

export function parseGrantOccurrenceKey(key: GrantOccurrenceKey): GrantOccurrenceIdentity {
  const [host, ownerId, assignmentId, grantRowId, pickIndexRaw] = key.split(OCCURRENCE_KEY_SEP)
  const pickIndex =
    pickIndexRaw !== undefined && pickIndexRaw.length > 0 ? Number(pickIndexRaw) : undefined
  return {
    host: host as GrantOccurrenceHost,
    ownerId: ownerId ?? '',
    assignmentId: assignmentId ?? '',
    grantRowId: grantRowId ?? '',
    ...(pickIndex !== undefined && Number.isInteger(pickIndex) ? { pickIndex } : {}),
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
  /**
   * When set, species and heritage traits use this level cap instead of
   * `characterLevel` (level 0 builds that retain species traits).
   */
  speciesTraitsMaxCharacterLevel?: number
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

  return resolveGrantGroupsForTrait(trait).flatMap((group) => {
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
      const levelCap =
        (assignment.host === 'speciesTrait' || assignment.host === 'heritageOption') &&
        filter.speciesTraitsMaxCharacterLevel !== undefined
          ? filter.speciesTraitsMaxCharacterLevel
          : filter.characterLevel
      if (levelCap !== undefined && pending.unlock.level > levelCap) {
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
