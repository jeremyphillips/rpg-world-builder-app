import {
  joinStatBlockProseDocument,
  renderTraitFacingBlocksHtml,
  type FacingDocument,
} from '@rpg/contracts'

import {
  resolveMonsterTraitDraftFacing,
  type MonsterTraitFacingValues,
} from '../../../facing/domains/trait/resolve-trait-facing'

type StatBlockTraitProjection = {
  heading: string
  descriptionHtml: string
  proseText: string
}

function projectFacingDocument(document: FacingDocument): StatBlockTraitProjection {
  const html = renderTraitFacingBlocksHtml(document.blocks) ?? ''
  return {
    heading: document.heading,
    descriptionHtml: html,
    proseText: joinStatBlockProseDocument(
      document.blocks.flatMap((block) => (block.kind === 'rules' ? block.document : [])),
    ),
  }
}

export function resolveTraitStatBlockRulesFacingForFormRow(input: {
  row: Record<string, unknown>
  monster: MonsterTraitFacingValues
}): StatBlockTraitProjection | undefined {
  const resolution = resolveMonsterTraitDraftFacing({ row: input.row, monster: input.monster })
  if (!('document' in resolution) || !resolution.document) return undefined
  return projectFacingDocument(resolution.document)
}
