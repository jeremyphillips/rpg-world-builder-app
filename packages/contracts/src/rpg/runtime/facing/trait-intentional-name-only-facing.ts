import type { ContentTrait } from '../../content/creature/traits/assignment/schema'

/** Stable key for catalog-backed name-only facing rows (heading without rules body). */
export function traitIntentionalNameOnlyFacingFingerprint(trait: ContentTrait): string {
  return `${trait.kind}:${trait.id}`
}

/**
 * Catalog-backed traits that intentionally ship with a heading only. Populated from
 * species, heritage, and monster seeds via the catalog policy test.
 */
export const TRAIT_INTENTIONAL_NAME_ONLY_FACING_FINGERPRINTS = new Set<string>([])

export function traitAllowsIntentionalNameOnlyFacing(trait: ContentTrait): boolean {
  return TRAIT_INTENTIONAL_NAME_ONLY_FACING_FINGERPRINTS.has(
    traitIntentionalNameOnlyFacingFingerprint(trait),
  )
}
