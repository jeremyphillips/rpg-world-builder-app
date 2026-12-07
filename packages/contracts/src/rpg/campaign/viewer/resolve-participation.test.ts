import { describe, expect, it } from 'vitest'

import {
  resolveCampaignOverviewMemberOnboardingState,
  resolveCampaignViewerParticipation,
} from './resolve-participation'

describe('resolveCampaignViewerParticipation', () => {
  it('returns none when role is null', () => {
    expect(
      resolveCampaignViewerParticipation({
        role: null,
        controlledCharacterId: null,
        userOwnedOpenParticipationCharacterIds: [],
      }),
    ).toBe('none')
  })

  it('returns staff for managers', () => {
    expect(
      resolveCampaignViewerParticipation({
        role: 'owner',
        controlledCharacterId: null,
        userOwnedOpenParticipationCharacterIds: [],
      }),
    ).toBe('staff')
  })

  it('returns active when control matches owned participation', () => {
    expect(
      resolveCampaignViewerParticipation({
        role: 'pc',
        controlledCharacterId: 'char_1',
        userOwnedOpenParticipationCharacterIds: ['char_1'],
      }),
    ).toBe('active')
  })

  it('returns onboarding_incomplete for pc without control or participation', () => {
    expect(
      resolveCampaignViewerParticipation({
        role: 'pc',
        controlledCharacterId: null,
        userOwnedOpenParticipationCharacterIds: [],
      }),
    ).toBe('onboarding_incomplete')
  })

  it('returns invalid for mismatched control and participation', () => {
    expect(
      resolveCampaignViewerParticipation({
        role: 'pc',
        controlledCharacterId: 'char_1',
        userOwnedOpenParticipationCharacterIds: ['char_2'],
      }),
    ).toBe('invalid')
  })
})

describe('resolveCampaignOverviewMemberOnboardingState', () => {
  it('maps active to character_added', () => {
    expect(resolveCampaignOverviewMemberOnboardingState('active')).toBe('character_added')
  })

  it('maps onboarding_incomplete', () => {
    expect(resolveCampaignOverviewMemberOnboardingState('onboarding_incomplete')).toBe(
      'onboarding_incomplete',
    )
  })
})
