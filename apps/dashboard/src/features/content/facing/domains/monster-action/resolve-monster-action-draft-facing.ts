import {
  FacingDocument,
  limitedUseSchema,
  resolveActionDisplayName,
  resolveLabeledDefinitionDisplayName,
  type FacingBlock,
  type FacingResolution,
  type HeadingNotation,
  type MonsterActionAttackProfile,
  type StatBlockProse,
  type StatBlockProseDocument,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type { MonsterActionSection } from '../../../monsters/lib/actions/references/monster-action-equipment-references'
import { monsterFormSectionRows } from '../../../monsters/lib/actions/sections/monster-action-section-access'
import {
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../../../monsters/lib/form/monster-form-derivation'
import { resolveActionStatBlockRulesFacingForForm } from '../../../monsters/lib/presentation/resolve-action-stat-block-rules-facing-for-form'
import type { MonsterFormValues } from '../../../monsters/lib/form/monster-form-values'

function attackLineDocument(line: string): StatBlockProseDocument {
  const paragraph: StatBlockProse = [{ kind: 'text', value: line }]
  return [paragraph]
}

function facingBlocksFromMonsterRules(input: {
  rulesProse?: StatBlockProseDocument
  descriptionHtml?: string
  attackLine?: string
}): FacingBlock[] {
  const blocks: FacingBlock[] = []
  if (input.rulesProse?.length) {
    blocks.push({ kind: 'rules', document: input.rulesProse })
  } else if (input.attackLine) {
    blocks.push({ kind: 'rules', document: attackLineDocument(input.attackLine) })
  }
  const description = input.descriptionHtml?.trim()
  if (description) blocks.push({ kind: 'richText', html: description })
  return blocks
}

function headingNotationsForDraftRow(
  row: Record<string, unknown>,
  values: MonsterFormValues,
): HeadingNotation[] {
  const notations: HeadingNotation[] = []
  const limitedUse = limitedUseSchema.safeParse(row.limitedUse)
  if (limitedUse.success) {
    notations.push({ kind: 'limited-use', limitedUse: limitedUse.data })
  }
  const onlyInFormIds = Array.isArray(row.onlyInFormIds)
    ? row.onlyInFormIds.filter((id): id is string => typeof id === 'string')
    : undefined
  if (onlyInFormIds?.length) {
    notations.push({
      kind: 'form-qualifier',
      input: {
        onlyInFormIds,
        forms: values.forms,
        creatureName: values.name,
      },
    })
  }
  return notations
}

export type MonsterActionFacingDraftResult = {
  resolution: FacingResolution
  attackProfile?: MonsterActionAttackProfile
}

export function resolveMonsterActionDraftFacing(input: {
  values: MonsterFormValues
  ctx: ContentFormCtx
  actionId: string
  section: MonsterActionSection
}): MonsterActionFacingDraftResult {
  const outcome = resolveActionStatBlockRulesFacingForForm(input)

  if (outcome.status !== 'ready') {
    return { resolution: { status: outcome.status, reason: outcome.reason } }
  }

  const blocks = facingBlocksFromMonsterRules({
    rulesProse: outcome.facing.rulesProse,
    descriptionHtml: outcome.facing.descriptionHtml,
    attackLine: outcome.facing.attackLine,
  })

  const draftRow = monsterFormSectionRows(input.values, input.section).find(
    (row) => row.id === input.actionId,
  )
  const identity =
    draftRow &&
    resolveActionDisplayName({
      action: draftRow,
      equipment: input.values.equipment,
      equipmentCatalog: monsterEquipmentCatalog(input.ctx),
      magicPropertyProvider: monsterMagicPropertyProvider(input.ctx),
      equipmentCatalogStatus: input.ctx.equipmentCatalogStatus ?? 'pending',
    })
  const resolvedIdentity =
    identity ?? resolveLabeledDefinitionDisplayName(outcome.facing.identityName)
  const notations = draftRow
    ? headingNotationsForDraftRow(draftRow as Record<string, unknown>, input.values)
    : []

  return {
    resolution: {
      status: 'ready',
      document: FacingDocument.create(resolvedIdentity, notations, blocks),
    },
    attackProfile: outcome.attackProfile,
  }
}
