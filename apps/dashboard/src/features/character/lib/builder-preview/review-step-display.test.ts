import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import { createStandaloneFinalSubmitFixture } from '@/test/fixtures/character-build-preview'

import { formatAbilityMethodLabel, resolveReviewReadyMessage } from './review-step-display'

describe('review-step-display', () => {
  const { context } = createStandaloneFinalSubmitFixture()

  it('formats ability method labels', () => {
    expect(formatAbilityMethodLabel('manual')).toBe('Custom scores')
    expect(formatAbilityMethodLabel('standard-array')).toBe('Fixed scores')
    expect(formatAbilityMethodLabel(undefined)).toBe('Not set')
  })

  it('returns a ready message when validation passes', () => {
    const { draft, resolution } = createStandaloneFinalSubmitFixture()

    expect(resolveReviewReadyMessage(draft, context, [], resolution)).toBe(
      'Your character is ready to create.',
    )
  })
})
