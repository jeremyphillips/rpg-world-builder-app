import { describe, expect, it, vi } from 'vitest'

import { loadCampaignOnboardingGate } from './load-campaign-onboarding-gate.lib'
import { loadCampaignMemberRelationshipForUser } from './membership/load-campaign-member-relationship.lib'
import { resolveCampaignOnboardingCompletionContext } from './resolve-campaign-onboarding-completion-context.lib'

vi.mock('./load-campaign-onboarding-gate.lib', () => ({
  loadCampaignOnboardingGate: vi.fn(),
}))

vi.mock('./membership/load-campaign-member-relationship.lib', () => ({
  loadCampaignMemberRelationshipForUser: vi.fn(),
}))

const mockedLoadGate = vi.mocked(loadCampaignOnboardingGate)
const mockedLoadRelationship = vi.mocked(loadCampaignMemberRelationshipForUser)

describe('resolveCampaignOnboardingCompletionContext', () => {
  it('returns already_complete for source:new while ready', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'complete',
      campaignId: 'camp_1',
      characterId: 'char_primary',
      activeCharacterIds: ['char_primary'],
    })
    mockedLoadRelationship.mockResolvedValue({
      health: 'ready',
      pcCharacterIds: ['char_primary'],
      input: {
        role: 'pc',
        userId: 'user_1',
        campaignId: 'camp_1',
        membershipId: 'mem_1',
        controlledCharacterId: 'char_primary',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        controlledCharacterOpenParticipationCampaignId: 'camp_1',
        userOpenParticipationsInCampaign: [],
        duplicateControlMembershipId: null,
      },
      userOwnedOpenParticipationCharacterIds: [],
      viewerState: { viewerState: { kind: 'ready' } },
      participationState: 'active',
      overviewOnboardingState: 'character_added',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'new' },
      }),
    ).resolves.toEqual({
      kind: 'terminal',
      result: {
        outcome: 'already_complete',
        campaignId: 'camp_1',
        currentCharacterId: 'char_primary',
      },
    })
  })

  it('returns idempotent for source:existing retries with the ready control id', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'complete',
      campaignId: 'camp_1',
      characterId: 'char_primary',
      activeCharacterIds: ['char_primary'],
    })
    mockedLoadRelationship.mockResolvedValue({
      health: 'ready',
      pcCharacterIds: ['char_primary'],
      input: {
        role: 'pc',
        userId: 'user_1',
        campaignId: 'camp_1',
        membershipId: 'mem_1',
        controlledCharacterId: 'char_primary',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        controlledCharacterOpenParticipationCampaignId: 'camp_1',
        userOpenParticipationsInCampaign: [],
        duplicateControlMembershipId: null,
      },
      userOwnedOpenParticipationCharacterIds: [],
      viewerState: { viewerState: { kind: 'ready' } },
      participationState: 'active',
      overviewOnboardingState: 'character_added',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'existing', characterId: 'char_primary' },
      }),
    ).resolves.toEqual({
      kind: 'terminal',
      result: {
        outcome: 'idempotent',
        campaignId: 'camp_1',
        characterId: 'char_primary',
      },
    })
  })

  it('returns already_complete for source:existing with a different ready id', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'complete',
      campaignId: 'camp_1',
      characterId: 'char_primary',
      activeCharacterIds: ['char_primary'],
    })
    mockedLoadRelationship.mockResolvedValue({
      health: 'ready',
      pcCharacterIds: ['char_primary'],
      input: {
        role: 'pc',
        userId: 'user_1',
        campaignId: 'camp_1',
        membershipId: 'mem_1',
        controlledCharacterId: 'char_primary',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        controlledCharacterOpenParticipationCampaignId: 'camp_1',
        userOpenParticipationsInCampaign: [],
        duplicateControlMembershipId: null,
      },
      userOwnedOpenParticipationCharacterIds: [],
      viewerState: { viewerState: { kind: 'ready' } },
      participationState: 'active',
      overviewOnboardingState: 'character_added',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'existing', characterId: 'char_missing' },
      }),
    ).resolves.toEqual({
      kind: 'terminal',
      result: {
        outcome: 'already_complete',
        campaignId: 'camp_1',
        currentCharacterId: 'char_primary',
      },
    })
  })

  it('returns ready context for eligible initial gate results', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'eligible',
      campaignId: 'camp_1',
      membershipId: 'mem_1',
      mode: 'initial',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'existing', characterId: 'char_1' },
      }),
    ).resolves.toEqual({
      kind: 'ready',
      context: { campaignId: 'camp_1', membershipId: 'mem_1' },
    })
  })

  it('returns conflict for source:new on reconnect', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'eligible',
      campaignId: 'camp_1',
      membershipId: 'mem_1',
      mode: 'reconnect',
      characterId: 'char_stale',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'new' },
      }),
    ).resolves.toEqual({
      kind: 'terminal',
      result: { outcome: 'conflict', campaignId: 'camp_1' },
    })
  })

  it('returns integrity when membership_invalid hides integrity health', async () => {
    mockedLoadGate.mockResolvedValue({
      kind: 'forbidden',
      reason: 'membership_invalid',
    })
    mockedLoadRelationship.mockResolvedValue({
      health: 'integrity.disjoint',
      pcCharacterIds: [],
      input: {
        role: 'pc',
        userId: 'user_1',
        campaignId: 'camp_1',
        membershipId: 'mem_1',
        controlledCharacterId: 'char_a',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        controlledCharacterOpenParticipationCampaignId: 'camp_1',
        userOpenParticipationsInCampaign: [
          {
            characterId: 'char_b',
            ownerUserId: 'user_1',
            openParticipationCampaignId: 'camp_1',
          },
        ],
        duplicateControlMembershipId: null,
      },
      userOwnedOpenParticipationCharacterIds: ['char_b'],
      viewerState: { viewerState: { kind: 'membership_integrity', health: 'integrity.disjoint' } },
      participationState: 'invalid',
      overviewOnboardingState: 'membership_integrity',
    })

    await expect(
      resolveCampaignOnboardingCompletionContext({
        campaignId: 'camp_1',
        userId: 'user_1',
        characterSource: { kind: 'new' },
      }),
    ).resolves.toEqual({
      kind: 'terminal',
      result: {
        outcome: 'integrity',
        campaignId: 'camp_1',
        health: 'integrity.disjoint',
      },
    })
  })
})
