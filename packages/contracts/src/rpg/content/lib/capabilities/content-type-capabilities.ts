import type { ContentTypeKey } from '../../../primitives/content/content-type-keys'
import { MONSTER_ACTION_SECTIONS } from '../../monster/sections/action-sections'

export {
  readProvenanceHostEntries,
  writeProvenanceHostEntries,
  type ProvenanceEntryHostPath,
} from '../../monster/sections/provenance-host-entries'

import type { ProvenanceEntryHostPath } from '../../monster/sections/provenance-host-entries'

/** Explicit opt-out when a duplicable type has no nested authored ids to regenerate. */
export const noNestedRegenerationRequired = 'none' as const

/** Nested paths with duplicate-time id regeneration handlers. */
export type NestedContentIdRegenerationPath =
  | 'features'
  | 'traits'
  | 'heritage'
  | 'connections.locations'
  | 'members.titles'
  | 'characterCreation.startingEquipment'

/** Per-type nested authored-id regeneration policy for duplication. */
export type NestedIdRegeneration =
  | typeof noNestedRegenerationRequired
  | { paths: readonly NestedContentIdRegenerationPath[] }

export interface ContentTypeCapability {
  canDuplicate: boolean
  nestedIdRegeneration: NestedIdRegeneration
  /** Empty when the type has not opted into entry provenance. */
  provenanceEntryHosts: readonly ProvenanceEntryHostPath[]
}

const noProvenanceHosts = [] as const satisfies readonly ProvenanceEntryHostPath[]

/**
 * Duplication capability registry — sibling to `CONTENT_ACCESS_CAPABILITIES`.
 * API route dispatch and dashboard Duplicate visibility both derive from this map.
 */
export const CONTENT_TYPE_CAPABILITIES: Record<ContentTypeKey, ContentTypeCapability> = {
  classes: {
    canDuplicate: true,
    nestedIdRegeneration: { paths: ['features', 'characterCreation.startingEquipment'] },
    provenanceEntryHosts: noProvenanceHosts,
  },
  spells: {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: noProvenanceHosts,
  },
  species: {
    canDuplicate: true,
    nestedIdRegeneration: { paths: ['traits', 'heritage'] },
    provenanceEntryHosts: noProvenanceHosts,
  },
  feats: {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: noProvenanceHosts,
  },
  equipment: {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: noProvenanceHosts,
  },
  'skill-proficiencies': {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: noProvenanceHosts,
  },
  organizations: {
    canDuplicate: true,
    nestedIdRegeneration: { paths: ['connections.locations', 'members.titles'] },
    provenanceEntryHosts: noProvenanceHosts,
  },
  locations: {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: noProvenanceHosts,
  },
  monsters: {
    canDuplicate: true,
    nestedIdRegeneration: noNestedRegenerationRequired,
    provenanceEntryHosts: [...MONSTER_ACTION_SECTIONS, 'traits'],
  },
}

export function canDuplicateContentType(contentType: ContentTypeKey): boolean {
  return CONTENT_TYPE_CAPABILITIES[contentType].canDuplicate
}

export function provenanceEntryHostsFor(
  contentType: ContentTypeKey,
): readonly ProvenanceEntryHostPath[] {
  return CONTENT_TYPE_CAPABILITIES[contentType].provenanceEntryHosts
}
