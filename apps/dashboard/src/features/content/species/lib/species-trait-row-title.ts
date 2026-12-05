import { contentTraitKindSchema, type ContentTraitKind } from '@rpg/contracts'

import type { MasterDetailRowTitleConfig } from '../../lib/master-detail/metadata/master-detail-row-title'
import type { TraitCaptionFacts } from '../../lib/master-detail/metadata/master-detail-caption-facts'

export function resolveTraitCaptionFacts(row: unknown): TraitCaptionFacts | undefined {
  if (row == null || typeof row !== 'object') return undefined
  const kindParse = contentTraitKindSchema.safeParse((row as { kind?: unknown }).kind)
  if (!kindParse.success) return undefined
  return { kind: kindParse.data as ContentTraitKind }
}

export const speciesTraitRowTitleConfig: MasterDetailRowTitleConfig = {
  contentKey: 'species-traits',
  env: {},
}

export function createSpeciesTraitRowTitleConfig(): MasterDetailRowTitleConfig {
  return speciesTraitRowTitleConfig
}

export const HERITAGE_OPTION_ROW_TITLE: MasterDetailRowTitleConfig = {
  contentKey: 'species-heritage-options',
  env: {},
}
