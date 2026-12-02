import { joinInlineMetadata } from '@rpg/contracts/primitives'

import { resolveMasterDetailSourceLabel } from './resolve-master-detail-source-label'

export type MasterDetailProvenance = 'system' | 'homebrew'
export type MasterDetailPersistence = 'new' | 'persisted'
export type MasterDetailCaptionSurface = 'list' | 'detail'

/**
 * Resolved caption facts for one master-detail row. Domain code sets classification;
 * the shared joiner assembles list and detail captions. See master-detail-metadata.md.
 */
export interface MasterDetailItemMeta {
  /** Shared resolver. System only when the id was on the loaded system entity. Not shown in captions. */
  provenance: MasterDetailProvenance
  /** Shared resolver. Persisted when the id is on the latest saved entity. `new` drives `Unsaved` in captions only. */
  persistence: MasterDetailPersistence
  /**
   * Domain kind classification (for example `Custom`, `Natural weapon`, `ASI`).
   * Shown on list and detail. Acquisition menu copy must not replace this slot.
   */
  kindLabel?: string
  /**
   * Secondary domain fact that is not a kind (package stats, form sizes). Appends after
   * `kindLabel` on both surfaces when set; never replaces kind. Omit when kind alone is enough.
   */
  summary?: string
  /**
   * Section placement when the editor renders multiple groups (for example `Actions`).
   * Detail caption only, and only when `groups.length > 1` for that panel.
   */
  sectionLabel?: string
  /**
   * Placement or progression only (for example `Level 1`). List: line above the title.
   * Detail: caption segment. Not dirty state, package stats, or other multi-fact phrases.
   */
  eyebrow?: string
}

/**
 * Chooses which resolved facts a surface shows. Target join order (see master-detail-metadata.md):
 * list — `kindLabel`, `summary?`, `Unsaved?`; detail — `sourceName?`, `eyebrow?`, `kindLabel?`,
 * `summary?`, `sectionLabel?`, `Unsaved?`. `sourceName` is override-only resolved `defaultName`.
 * Provenance never appears in captions.
 */
export function joinMasterDetailCaption(
  meta: MasterDetailItemMeta,
  surface: MasterDetailCaptionSurface,
  sourceName?: string,
): string {
  const state =
    meta.persistence === 'new'
      ? resolveMasterDetailSourceLabel('unsaved')
      : meta.kindLabel
        ? undefined
        : resolveMasterDetailSourceLabel(meta.provenance)

  return joinInlineMetadata([
    surface === 'detail' ? sourceName : undefined,
    surface === 'detail' ? meta.eyebrow : undefined,
    surface === 'list' ? (meta.summary ?? meta.kindLabel) : meta.kindLabel,
    surface === 'detail' ? meta.sectionLabel : undefined,
    state,
  ])
}
