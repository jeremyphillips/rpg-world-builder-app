import {
  CLASS_FEATURE_KIND_ENTRIES,
  formatCharacterLevelLabel,
  formatCreatureSizeList,
  formatStartingEquipmentOptionCompactSummary,
  getMonsterActionKindLabel,
  type ClassFeatureKind,
  type ContentTraitKind,
} from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

import type { ContentRowIdentityKey } from '../../facing/content-row-identity.types'
import { MONSTER_TRUE_FORM_HEADING } from '../../monsters/lib/monster-form-labels'
import type { MasterDetailListMetaInput } from './master-detail-row-title'
import type {
  ClassFeatureCaptionFacts,
  MonsterActionCaptionFacts,
  MonsterDefinedFormCaptionFacts,
  MasterDetailCaptionFacts,
  StartingEquipmentCaptionFacts,
  TraitCaptionFacts,
} from './master-detail-caption-facts'

const TRAIT_KIND_CAPTION_LABELS: Record<ContentTraitKind, string> = {
  custom: 'Custom',
  grant: 'Grant',
  save: 'Saving throw',
  template: 'Template',
}

function classFeatureKindCaption(kind: ClassFeatureKind | undefined): string | undefined {
  if (!kind) return undefined
  if (kind === 'custom') return 'Custom'
  return CLASS_FEATURE_KIND_ENTRIES[kind].label
}

function projectClassFeatureCaptionFacts(
  facts: ClassFeatureCaptionFacts,
): MasterDetailListMetaInput {
  const level = facts.level
  return {
    ...(level != null ? { eyebrow: formatCharacterLevelLabel(level) } : {}),
    kindLabel: classFeatureKindCaption(facts.kind),
  }
}

function projectStartingEquipmentCaptionFacts(
  facts: StartingEquipmentCaptionFacts,
): MasterDetailListMetaInput {
  const summary = formatStartingEquipmentOptionCompactSummary({
    itemCount: facts.itemCount,
    wealth: facts.wealth,
  })
  return summary ? { summary } : {}
}

function projectTraitCaptionFacts(facts: TraitCaptionFacts): MasterDetailListMetaInput {
  const kind = facts.kind
  const kindLabel = kind ? TRAIT_KIND_CAPTION_LABELS[kind] : undefined
  return kindLabel ? { kindLabel } : {}
}

function projectMonsterActionCaptionFacts(
  facts: MonsterActionCaptionFacts,
): MasterDetailListMetaInput {
  const kind = facts.kind
  return kind ? { kindLabel: getMonsterActionKindLabel(kind) } : {}
}

function projectMonsterDefinedFormCaptionFacts(
  facts: MonsterDefinedFormCaptionFacts,
): MasterDetailListMetaInput {
  const sizeLabel =
    facts.sizes && facts.sizes.length > 0 ? formatCreatureSizeList(facts.sizes) : undefined
  if (facts.designatedTrueForm) {
    const parts = [MONSTER_TRUE_FORM_HEADING, 'Base statistics', ...(sizeLabel ? [sizeLabel] : [])]
    return { summary: joinInlineMetadata(parts) }
  }
  if (sizeLabel) return { summary: sizeLabel }
  return {}
}

export function projectMasterDetailCaptionFacts(
  contentKey: ContentRowIdentityKey,
  facts: MasterDetailCaptionFacts | undefined,
): MasterDetailListMetaInput {
  if (!facts) return {}

  switch (contentKey) {
    case 'class-features':
      return projectClassFeatureCaptionFacts(facts as ClassFeatureCaptionFacts)
    case 'class-starting-equipment-options':
      return projectStartingEquipmentCaptionFacts(facts as StartingEquipmentCaptionFacts)
    case 'species-traits':
    case 'species-heritage-options':
    case 'monster-traits':
      return projectTraitCaptionFacts(facts as TraitCaptionFacts)
    case 'monster-actions':
      return projectMonsterActionCaptionFacts(facts as MonsterActionCaptionFacts)
    case 'monster-defined-forms':
      return projectMonsterDefinedFormCaptionFacts(facts as MonsterDefinedFormCaptionFacts)
    default: {
      const _exhaustive: never = contentKey
      return _exhaustive
    }
  }
}
