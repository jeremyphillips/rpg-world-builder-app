import { renderTraitFacingBlocksHtml, type FacingDocument } from '@rpg/contracts'

import { resolveMonsterTraitDraftFacing } from '../../../facing/domains/trait/resolve-trait-facing'
import type { MonsterFormValues } from '../monster-form-values'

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
  monster: Pick<MonsterFormValues, 'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'>
}): StatBlockTraitProjection | undefined {
  const resolution = resolveMonsterTraitDraftFacing({ row: input.row, monster: input.monster })
  if (resolution.status !== 'ready') return undefined
  return projectFacingDocument(resolution.document)
}
