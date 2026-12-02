import {
  CLASS_FEATURE_KIND_ENTRIES,
  CONTENT_TRAIT_KIND_LABELS,
  formatCharacterLevelLabel,
  formatCreatureSizeList,
  formatStartingEquipmentOptionCompactSummary,
  getMonsterActionKindLabel,
  type ClassFeatureKind,
} from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

import type { ContentRowIdentityKey } from '../../facing/content-row-identity.types'
import { MONSTER_TRUE_FORM_HEADING } from '../../monsters/lib/monster-form-labels'
import type {
  ClassFeatureCaptionFacts,
  MasterDetailCaptionFacts,
  MonsterActionCaptionFacts,
  MonsterDefinedFormCaptionFacts,
  StartingEquipmentCaptionFacts,
  TraitCaptionFacts,
} from './master-detail-caption-facts'
import { resolveMasterDetailSourceLabel } from './resolve-master-detail-source-label'

export type MasterDetailProvenance = 'system' | 'homebrew'
export type MasterDetailPersistence = 'new' | 'persisted'

/**
 * Resolved caption facts for one master-detail row. Domain code supplies structured
 * `captionFacts`; `projectMasterDetailCaption` is the only formatter. See master-detail-metadata.md.
 */
export interface MasterDetailItemMeta {
  /** Shared resolver. System only when the id was on the loaded system entity. Not shown in captions. */
  provenance: MasterDetailProvenance
  /** Shared resolver. Persisted when the id is on the latest saved entity. `new` drives `Unsaved` in captions only. */
  persistence: MasterDetailPersistence
  /**
   * Section placement when the editor renders multiple groups (for example `Actions`).
   * Detail caption only, and only when `groups.length > 1` for that panel.
   */
  sectionLabel?: string
  /** Content key that selects how `captionFacts` format (from embedded list dispatch). */
  captionContentKey?: ContentRowIdentityKey
  /** Structured caption payload — not preformatted strings. */
  captionFacts?: MasterDetailCaptionFacts
}

export type ProjectedMasterDetailCaption = {
  listEyebrow?: string
  listCaption: string
  detailCaption: string
}

type CaptionSegments = {
  classification?: string
  measure?: string
  level?: number
}

function classFeatureClassification(kind: ClassFeatureKind | undefined): string | undefined {
  if (!kind) return undefined
  if (kind === 'custom') return 'Custom'
  return CLASS_FEATURE_KIND_ENTRIES[kind].label
}

function captionSegmentsForContentKey(
  contentKey: ContentRowIdentityKey,
  facts: MasterDetailCaptionFacts,
): CaptionSegments {
  switch (contentKey) {
    case 'class-features': {
      const f = facts as ClassFeatureCaptionFacts
      return {
        classification: classFeatureClassification(f.kind),
        level: f.level,
      }
    }
    case 'class-starting-equipment-options': {
      const f = facts as StartingEquipmentCaptionFacts
      const measure = formatStartingEquipmentOptionCompactSummary({
        itemCount: f.itemCount,
        wealth: f.wealth,
      })
      return measure ? { measure } : {}
    }
    case 'species-traits':
    case 'species-heritage-options':
    case 'monster-traits': {
      const f = facts as TraitCaptionFacts
      const kind = f.kind
      return kind ? { classification: CONTENT_TRAIT_KIND_LABELS[kind] } : {}
    }
    case 'monster-actions': {
      const f = facts as MonsterActionCaptionFacts
      return f.kind ? { classification: getMonsterActionKindLabel(f.kind) } : {}
    }
    case 'monster-defined-forms': {
      const f = facts as MonsterDefinedFormCaptionFacts
      const sizeMeasure =
        f.sizes && f.sizes.length > 0 ? formatCreatureSizeList(f.sizes) : undefined
      if (f.designatedTrueForm) {
        return {
          classification: MONSTER_TRUE_FORM_HEADING,
          ...(sizeMeasure ? { measure: sizeMeasure } : {}),
        }
      }
      return sizeMeasure ? { measure: sizeMeasure } : {}
    }
    default: {
      const _exhaustive: never = contentKey
      return _exhaustive
    }
  }
}

/** Formats list eyebrow, list caption, and detail caption from semantic meta facts. */
export function projectMasterDetailCaption(
  meta: MasterDetailItemMeta,
  defaultName?: string,
): ProjectedMasterDetailCaption {
  const unsaved = meta.persistence === 'new' ? resolveMasterDetailSourceLabel('unsaved') : undefined

  const segments =
    meta.captionContentKey && meta.captionFacts
      ? captionSegmentsForContentKey(meta.captionContentKey, meta.captionFacts)
      : {}

  const levelLabel = segments.level != null ? formatCharacterLevelLabel(segments.level) : undefined

  const listCaption = joinInlineMetadata([segments.classification, segments.measure, unsaved])
  const detailCaption = joinInlineMetadata([
    defaultName,
    levelLabel,
    segments.classification,
    segments.measure,
    meta.sectionLabel,
    unsaved,
  ])

  return {
    ...(levelLabel ? { listEyebrow: levelLabel } : {}),
    listCaption,
    detailCaption,
  }
}
