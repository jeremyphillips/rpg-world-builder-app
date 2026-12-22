import {
  FacingDocument,
  monsterRichTextIsEmpty,
  resolveAuthoredName,
  resolveGrantRulesProse,
  type ClassBodyFeature,
  type FacingBlock,
  type FacingResolution,
  type FacingReason,
  type GrantRulesProseContext,
} from '@rpg/contracts'

import { type FeatureRowForm } from '../../../../classes/lib/class-feature-form-fields'

function blocksFromCustomRow(
  row: FeatureRowForm,
  grantContext?: GrantRulesProseContext,
): { blocks: FacingBlock[]; reason?: FacingReason } {
  const blocks: FacingBlock[] = []
  const description = row.description?.trim()
  if (description && !monsterRichTextIsEmpty(description)) {
    blocks.push({ kind: 'richText', html: description })
  }
  const { prose: grantProse, reason } = resolveGrantRulesProse(row.grantGroups ?? [], grantContext)
  if (grantProse.length) blocks.push({ kind: 'rules', document: grantProse })
  for (const table of row.tables ?? []) {
    blocks.push({ kind: 'table', table })
  }
  return { blocks, reason }
}

export function resolveCustomClassFeatureFacing(
  row: FeatureRowForm & { kind: 'custom' },
  grantContext?: GrantRulesProseContext,
): FacingResolution {
  const { blocks, reason } = blocksFromCustomRow(row, grantContext)
  const identity = resolveAuthoredName(row.name)
  if (reason)
    return { status: 'unavailable', reason, document: FacingDocument.create(identity, [], blocks) }
  if (blocks.length === 0) {
    return { status: 'incomplete', reason: { code: 'missing-rules-text' } }
  }
  return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
}

export function resolvePersistedCustomClassFeatureFacing(
  feature: Extract<ClassBodyFeature, { kind: 'custom' }>,
  grantContext?: GrantRulesProseContext,
): FacingResolution {
  return resolveCustomClassFeatureFacing(
    {
      id: feature.id,
      kind: 'custom',
      name: feature.name,
      description: feature.description,
      level: String(feature.level),
      grantGroups: feature.grantGroups ?? [],
      tables: feature.tables ?? [],
      available: 'available' in feature && feature.available === false ? false : true,
    },
    grantContext,
  )
}
