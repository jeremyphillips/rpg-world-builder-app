import {
  joinStatBlockProseDocument,
  renderTraitFacingBlocksHtml,
  type FacingDocument,
  type FacingResolution,
  type Monster,
} from '@rpg/contracts'

import { facingReasonMessage } from '../../../facing/facing-reason-message'
import {
  monsterPersistedTraitHeading,
  resolveMonsterTraitDraftFacing,
  resolveMonsterTraitPersistedFacing,
  type MonsterTraitFacingValues,
} from '../../../facing/domains/trait/resolve-trait-facing'

export type StatBlockTraitProjection = {
  heading: string
  descriptionHtml: string
  proseText: string
}

function escapeStatBlockText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function htmlParagraph(text: string): string {
  return `<p>${escapeStatBlockText(text)}</p>`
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

function traitFacingFallbackHeading(
  trait: Monster['traits'][number],
  row?: Record<string, unknown>,
): string {
  if (row && typeof row.name === 'string' && row.name.trim()) return row.name.trim()
  return monsterPersistedTraitHeading(trait)
}

export function projectTraitFacingResolution(
  resolution: FacingResolution,
  fallbackHeading: string,
): StatBlockTraitProjection | undefined {
  if (resolution.status === 'inapplicable') return undefined

  const document = 'document' in resolution ? resolution.document : undefined
  const heading = document?.heading ?? fallbackHeading
  const documentHtml = document ? (renderTraitFacingBlocksHtml(document.blocks) ?? '') : ''

  if (resolution.status === 'ready') {
    if (!document) return undefined
    return projectFacingDocument(document)
  }

  if (
    resolution.status === 'incomplete' ||
    resolution.status === 'unavailable' ||
    resolution.status === 'invalid'
  ) {
    const reasonMessage = facingReasonMessage(resolution.reason)
    const descriptionHtml = documentHtml
      ? `${documentHtml}${htmlParagraph(reasonMessage)}`
      : htmlParagraph(reasonMessage)
    return {
      heading,
      descriptionHtml,
      proseText: document
        ? joinStatBlockProseDocument(
            document.blocks.flatMap((block) => (block.kind === 'rules' ? block.document : [])),
          )
        : reasonMessage,
    }
  }

  return undefined
}

export function resolveTraitStatBlockRulesFacing(input: {
  trait: Monster['traits'][number]
  monster: MonsterTraitFacingValues
}): StatBlockTraitProjection | undefined {
  const resolution = resolveMonsterTraitPersistedFacing(input)
  return projectTraitFacingResolution(resolution, monsterPersistedTraitHeading(input.trait))
}

export function resolveTraitStatBlockRulesFacingForFormRow(input: {
  row: Record<string, unknown>
  monster: MonsterTraitFacingValues
}): StatBlockTraitProjection | undefined {
  const id = typeof input.row.id === 'string' ? input.row.id : 'preview'
  const trait = { ...input.row, id } as Monster['traits'][number]
  const resolution = resolveMonsterTraitDraftFacing({ row: input.row, monster: input.monster })
  return projectTraitFacingResolution(resolution, traitFacingFallbackHeading(trait, input.row))
}
