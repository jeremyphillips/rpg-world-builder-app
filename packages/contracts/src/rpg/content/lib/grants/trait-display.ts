import { resolveTraitDisplayName } from '../../naming/resolve-trait-display-name'
import type { ContentTrait } from './grants'

export type { TraitFacingParts } from './trait-facing'
export type { TraitFacingHost } from './trait-facing-host'
export { resolveTraitFacingParts, renderTraitFacingBodyHtml } from './trait-facing'

/** Resolves display name for list labels and breadcrumbs. */
export function resolveTraitName(trait: ContentTrait): string {
  return resolveTraitDisplayName(trait).name
}
