import { renderTraitFacingBlocksHtml, type FacingDocument } from '@rpg/contracts'

import {
  resolveMonsterTraitDraftFacing,
  type MonsterTraitFacingValues,
} from '../../../facing/domains/trait/resolve-trait-facing'

type StatBlockTraitProjection = {
  heading: string
  descriptionHtml: string
  proseText: string
}

function proseTextFromDocument(document: FacingDocument): string {
  for (const block of document.blocks) {
    if (block.kind !== 'rules') continue
    for (const paragraph of block.document) {
      const text = paragraph
        .filter((segment) => segment.kind === 'text')
        .map((segment) => (segment.kind === 'text' ? segment.value : ''))
        .join('')
        .trim()
      if (text) return text
    }
  }
  return ''
}

function projectFacingDocument(document: FacingDocument): StatBlockTraitProjection {
  const html = renderTraitFacingBlocksHtml(document.blocks) ?? ''
  return {
    heading: document.heading,
    descriptionHtml: html,
    proseText: proseTextFromDocument(document),
  }
}

export function resolveTraitStatBlockRulesFacingForFormRow(input: {
  row: Record<string, unknown>
  monster: MonsterTraitFacingValues
}): StatBlockTraitProjection | undefined {
  const resolution = resolveMonsterTraitDraftFacing({ row: input.row, monster: input.monster })
  if (resolution.status !== 'ready') return undefined
  return projectFacingDocument(resolution.document)
}
