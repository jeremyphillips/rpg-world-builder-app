/* eslint-disable boundaries/dependencies -- Facing blocks carry content table and stat-block prose shapes at integration boundaries. */
import type { ContentTable } from '../../content/tables/content-table'
import type { StatBlockProseDocument } from '../../runtime/prose/stat-block-prose'

import type { FacingReason } from './facing-reason'
import { resolvedDisplayNameName, type ResolvedDisplayName } from './resolved-display-name'
import { interpretHeadingNotations, type HeadingNotation } from './heading-notation'

function composeRulesHeading(identityName: string, notationParts: readonly string[]): string {
  const details = notationParts.filter((part) => part.trim().length > 0)
  if (details.length === 0) return identityName
  return `${identityName} (${details.join('; ')})`
}

export type FacingRichTextBlock = {
  kind: 'richText'
  html: string
}

export type FacingRulesBlock = {
  kind: 'rules'
  document: StatBlockProseDocument
}

export type FacingTableBlock = {
  kind: 'table'
  table: ContentTable
}

export type FacingBlock = FacingRichTextBlock | FacingRulesBlock | FacingTableBlock

export class FacingDocument {
  readonly identity: ResolvedDisplayName
  readonly heading: string
  readonly blocks: readonly FacingBlock[]

  private constructor(
    identity: ResolvedDisplayName,
    heading: string,
    blocks: readonly FacingBlock[],
  ) {
    this.identity = identity
    this.heading = heading
    this.blocks = blocks
  }

  /** @internal Sole constructor path for facing producers in this package. */
  static create(
    identity: ResolvedDisplayName,
    notation: readonly HeadingNotation[],
    blocks: readonly FacingBlock[],
  ): FacingDocument {
    const identityName = resolvedDisplayNameName(identity)
    const notationParts = interpretHeadingNotations(identityName, notation)
    const heading = composeRulesHeading(identityName, notationParts)
    return new FacingDocument(identity, heading, blocks)
  }
}

export type FacingResolution =
  | {
      status: 'ready'
      document: FacingDocument
    }
  | {
      status: 'incomplete'
      reason: FacingReason
      document?: FacingDocument
    }
  | {
      status: 'unavailable'
      reason: FacingReason
    }
  | {
      status: 'failed'
      reason: FacingReason
    }
  | {
      status: 'invalid'
      reason: FacingReason
    }
  | {
      status: 'inapplicable'
    }
