import { describe, expect, it } from 'vitest'

import type { LoadedCampaignMemberRelationship } from '../../membership/load-campaign-member-relationship.lib'
import { minimalStandalonePcDraft } from '../../../../test/fixtures/character-builder-drafts'
import { resolveAssignmentOutcomeBeforeWrite } from './resolve-campaign-character-assignment-write-outcome.lib'

function loadedFixture(
  overrides: Partial<LoadedCampaignMemberRelationship> &
    Pick<LoadedCampaignMemberRelationship, 'health' | 'input'>,
): LoadedCampaignMemberRelationship {
  return {
    pcCharacterIds: [],
    userOwnedOpenParticipationCharacterIds: [],
    viewerState: { viewerState: { kind: 'onboarding_incomplete' } },
    participationState: 'onboarding_incomplete',
    overviewOnboardingState: 'onboarding_incomplete',
    ...overrides,
  }
}

describe('resolveAssignmentOutcomeBeforeWrite', () => {
  const campaignId = 'camp_1'

  it('returns conflict for source:new on repair health', () => {
    const result = resolveAssignmentOutcomeBeforeWrite({
      campaignId,
      loaded: loadedFixture({
        health: 'repair.control_without_participation',
        input: {
          role: 'pc',
          userId: 'user_1',
          campaignId,
          membershipId: 'mem_1',
          controlledCharacterId: 'char_1',
          controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
          controlledCharacterOpenParticipationCampaignId: null,
          userOpenParticipationsInCampaign: [],
          duplicateControlMembershipId: null,
        },
      }),
      characterSource: { kind: 'new', draft: minimalStandalonePcDraft() },
      characterId: 'char_1',
    })

    expect(result).toEqual({ outcome: 'conflict', campaignId })
  })

  it('returns conflict when reconnect id mismatches repair participation', () => {
    const result = resolveAssignmentOutcomeBeforeWrite({
      campaignId,
      loaded: loadedFixture({
        health: 'repair.participation_without_control',
        userOwnedOpenParticipationCharacterIds: ['char_open'],
        input: {
          role: 'pc',
          userId: 'user_1',
          campaignId,
          membershipId: 'mem_1',
          controlledCharacterId: null,
          controlledCharacter: { kind: 'absent' },
          controlledCharacterOpenParticipationCampaignId: null,
          userOpenParticipationsInCampaign: [
            {
              characterId: 'char_open',
              ownerUserId: 'user_1',
              openParticipationCampaignId: campaignId,
            },
          ],
          duplicateControlMembershipId: null,
        },
      }),
      characterSource: { kind: 'existing', characterId: 'char_other' },
      characterId: 'char_other',
    })

    expect(result).toEqual({ outcome: 'conflict', campaignId })
  })
})
