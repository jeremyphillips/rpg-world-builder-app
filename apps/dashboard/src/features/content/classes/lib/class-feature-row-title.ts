import { classFeatureKindSchema, type ClassFeatureKind } from '@rpg/contracts'

import type { MasterDetailRowTitleConfig } from '../../lib/master-detail/metadata/master-detail-row-title'
import type { ClassFeatureCaptionFacts } from '../../lib/master-detail/metadata/master-detail-caption-facts'

function readFeatureLevel(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value.trim())
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

export function resolveClassFeatureCaptionFacts(
  row: unknown,
): ClassFeatureCaptionFacts | undefined {
  if (row == null || typeof row !== 'object') return undefined
  const record = row as { kind?: unknown; level?: unknown }
  const kindParse = classFeatureKindSchema.safeParse(record.kind)
  const level = readFeatureLevel(record.level)
  if (!kindParse.success && level == null) return undefined
  return {
    ...(kindParse.success ? { kind: kindParse.data as ClassFeatureKind } : {}),
    ...(level != null ? { level } : {}),
  }
}

export function classFeatureRowTitleConfig(className?: string): MasterDetailRowTitleConfig {
  return {
    contentKey: 'class-features',
    env: { className },
  }
}

export function createClassFeatureRowTitleConfig(className?: string): MasterDetailRowTitleConfig {
  return classFeatureRowTitleConfig(className)
}
