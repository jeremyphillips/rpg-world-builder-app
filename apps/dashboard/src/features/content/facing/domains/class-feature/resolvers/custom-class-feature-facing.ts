import {
  FacingDocument,
  monsterRichTextIsEmpty,
  resolveAuthoredName,
  resolveGrantRulesProse,
  type ClassBodyFeature,
  type FacingBlock,
  type FacingResolution,
} from '@rpg/contracts'

import { type FeatureRowForm } from '../../../../classes/lib/class-feature-form-fields'

function blocksFromCustomRow(row: FeatureRowForm): FacingBlock[] {
  const blocks: FacingBlock[] = []
  const description = row.description?.trim()
  if (description && !monsterRichTextIsEmpty(description)) {
    blocks.push({ kind: 'richText', html: description })
  }
  const grantProse = resolveGrantRulesProse(row.grantGroups ?? [])
  if (grantProse.length) blocks.push({ kind: 'rules', document: grantProse })
  for (const table of row.tables ?? []) {
    blocks.push({ kind: 'table', table })
  }
  return blocks
}

export function resolveCustomClassFeatureFacing(
  row: FeatureRowForm & { kind: 'custom' },
): FacingResolution {
  const blocks = blocksFromCustomRow(row)
  if (blocks.length === 0) {
    return { status: 'incomplete', reason: { code: 'missing-rules-text' } }
  }
  const identity = resolveAuthoredName(row.name)
  return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
}

export function resolvePersistedCustomClassFeatureFacing(
  feature: Extract<ClassBodyFeature, { kind: 'custom' }>,
): FacingResolution {
  return resolveCustomClassFeatureFacing({
    id: feature.id,
    kind: 'custom',
    name: feature.name,
    description: feature.description,
    level: feature.level,
    grantGroups: feature.grantGroups ?? [],
    tables: feature.tables ?? [],
    available: 'available' in feature && feature.available === false ? false : true,
  })
}
