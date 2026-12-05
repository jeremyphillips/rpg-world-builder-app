/**
 * Compile-time probes for ability-preview policy, branding, and context types.
 */
import { describe, expectTypeOf, it } from 'vitest'

import type { AbilityPreviewContextAdapter } from '../ability/ability-preview-context'
import type { AbilityPreviewPolicyId } from '../ability/ability-preview-policy'
import type { AbilityPreviewResolved } from '../ability/resolve-ability-preview'

describe('ability preview type fixtures', () => {
  it('anchors branded resolved and closed adapter shapes', () => {
    const unbrandedResolved = { status: 'resolved' as const, value: 13 }
    const viaVariable = unbrandedResolved
    // @ts-expect-error — resolved preview values must come from resolveAbilityPreview
    const _branded: AbilityPreviewResolved = viaVariable

    const withRead = {
      kind: 'direct' as const,
      abilityScoresPath: 'scores',
      proficiencyBonusPath: 'proficiencyBonus',
      read: () => ({ str: 10 }),
    }
    // @ts-expect-error — context adapter must not carry a read callback
    const _withRead: AbilityPreviewContextAdapter = withRead

    const policyWithGrouping = {
      id: 'ability-attack',
      grouping: 'str-dex-first',
    }
    // @ts-expect-error — policy argument is a closed id union, not a config object
    const _policy: AbilityPreviewPolicyId = policyWithGrouping

    expectTypeOf(unbrandedResolved).not.toMatchTypeOf<AbilityPreviewResolved>()
  })
})
