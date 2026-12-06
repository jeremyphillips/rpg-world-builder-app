import { monsterRichTextIsEmpty } from '../../content/monster/action/refinements/save-refinements'
import type { ContentTrait } from '../../content/creature/traits/assignment/schema'
import { renderTraitFacingBlocksHtml, resolveTraitFacing } from './resolve-trait-facing'
import type { TraitFacingHost } from './trait-facing-host'
import { traitIntentionalNameOnlyFacingFingerprint } from './trait-intentional-name-only-facing'

function traitHasEmptyCustomBody(trait: ContentTrait): boolean {
  if (trait.kind !== 'custom') return false
  const noDescription =
    trait.description === undefined ||
    !trait.description.trim() ||
    monsterRichTextIsEmpty(trait.description)
  const noGrants = !trait.grantGroups?.length
  return noDescription && noGrants
}

/** Structural candidates for intentional name-only facing (heading without rules body). */
export function traitIsIntentionalNameOnlyFacingCandidate(
  trait: ContentTrait,
  host: TraitFacingHost,
): boolean {
  if (traitHasEmptyCustomBody(trait)) return true

  const facing = resolveTraitFacing(trait, host)
  const html =
    'document' in facing && facing.document
      ? (renderTraitFacingBlocksHtml(facing.document.blocks) ?? '')
      : ''
  const emptyHtml = !html || monsterRichTextIsEmpty(html)
  if (!emptyHtml) return false

  if (facing.status === 'ready') return true
  return facing.status === 'incomplete' && facing.reason?.code === 'missing-rules-text'
}

export function traitIntentionalNameOnlyFacingFingerprintFromCandidate(
  trait: ContentTrait,
  host: TraitFacingHost,
): string | undefined {
  return traitIsIntentionalNameOnlyFacingCandidate(trait, host)
    ? traitIntentionalNameOnlyFacingFingerprint(trait)
    : undefined
}
