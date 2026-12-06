import { describe, expect, it } from 'vitest'

import {
  contentTraitSchema,
  monsterRichTextIsEmpty,
  renderTraitFacingBlocksHtml,
  resolveTraitFacing,
  traitIntentionalNameOnlyFacingFingerprint,
  TRAIT_INTENTIONAL_NAME_ONLY_FACING_FINGERPRINTS,
  type ContentTrait,
  type TraitFacingHost,
} from '@rpg/contracts'

import { loadSeedMonsters } from './monsters'
import { loadSeedSpecies } from './species'

const RULESET = 'srd-cc-5.2.1' as const
const speciesHost: TraitFacingHost = { host: 'species' }

function collectIntentionalNameOnlyFingerprints(
  traits: readonly ContentTrait[],
  host: TraitFacingHost,
): string[] {
  const fingerprints: string[] = []
  for (const trait of traits) {
    const facing = resolveTraitFacing(trait, host)
    if (facing.status !== 'ready' || !('document' in facing)) continue
    const html = renderTraitFacingBlocksHtml(facing.document.blocks)
    if (html && !monsterRichTextIsEmpty(html)) continue
    fingerprints.push(traitIntentionalNameOnlyFacingFingerprint(trait))
  }
  return fingerprints
}

describe('trait intentional name-only facing catalog policy', () => {
  it('matches the contracts allowlist for species, heritage, and monster seeds', () => {
    const discovered = new Set<string>()

    for (const species of loadSeedSpecies(RULESET)) {
      for (const trait of species.traits) {
        for (const fingerprint of collectIntentionalNameOnlyFingerprints(
          [contentTraitSchema.parse(trait)],
          speciesHost,
        )) {
          discovered.add(fingerprint)
        }
      }
      for (const option of species.heritage?.options ?? []) {
        for (const fingerprint of collectIntentionalNameOnlyFingerprints(
          [contentTraitSchema.parse(option)],
          speciesHost,
        )) {
          discovered.add(fingerprint)
        }
      }
    }

    const monsterHost = (name: string): TraitFacingHost => ({
      host: 'monster',
      subject: `the ${name.toLowerCase()}`,
      lairEnabled: false,
    })

    for (const monster of loadSeedMonsters(RULESET)) {
      for (const trait of monster.traits) {
        const parsed = contentTraitSchema.safeParse(trait)
        if (!parsed.success) continue
        for (const fingerprint of collectIntentionalNameOnlyFingerprints(
          [parsed.data],
          monsterHost(monster.name),
        )) {
          discovered.add(fingerprint)
        }
      }
    }

    expect([...discovered].sort()).toEqual(
      [...TRAIT_INTENTIONAL_NAME_ONLY_FACING_FINGERPRINTS].sort(),
    )
  })
})
