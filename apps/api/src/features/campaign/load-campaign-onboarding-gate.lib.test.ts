import { describe, expect, it, vi } from 'vitest'

import { loadCampaignOnboardingGate } from './load-campaign-onboarding-gate.lib'
import { findCampaignById } from './find-campaign-by-id'
import { loadCampaignMemberRelationshipForUser } from './membership/load-campaign-member-relationship.lib'

vi.mock('./find-campaign-by-id', () => ({
  findCampaignById: vi.fn(),
}))

vi.mock('./membership/load-campaign-member-relationship.lib', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./membership/load-campaign-member-relationship.lib')>()
  return {
    ...actual,
    loadCampaignMemberRelationshipForUser: vi.fn(),
  }
})

const mockedFindCampaign = vi.mocked(findCampaignById)
const mockedLoadRelationship = vi.mocked(loadCampaignMemberRelationshipForUser)

function makeLoadedRelationship(
  overrides: Partial<
    NonNullable<Awaited<ReturnType<typeof loadCampaignMemberRelationshipForUser>>>
  > &
    Pick<
      NonNullable<Awaited<ReturnType<typeof loadCampaignMemberRelationshipForUser>>>,
      'health' | 'input'
    >,
) {
  return {
    health: overrides.health,
    pcCharacterIds: overrides.pcCharacterIds ?? [],
    input: overrides.input,
    userOwnedOpenParticipationCharacterIds: overrides.userOwnedOpenParticipationCharacterIds ?? [],
    viewerState: overrides.viewerState ?? { viewerState: { kind: 'ready' as const } },
    participationState: overrides.participationState ?? 'invalid',
    overviewOnboardingState: overrides.overviewOnboardingState,
  }
}

describe('loadCampaignOnboardingGate', () => {
  it('returns not_found when the campaign does not exist', async () => {
    mockedFindCampaign.mockResolvedValue(null)

    await expect(
      loadCampaignOnboardingGate({ campaignId: 'camp_missing', userId: 'user_1' }),
    ).resolves.toEqual({ kind: 'not_found' })
  })

  it('returns forbidden for staff memberships', async () => {
    mockedFindCampaign.mockResolvedValue({
      id: 'camp_1',
      identity: { name: 'Staff Campaign' },
    } as Awaited<ReturnType<typeof findCampaignById>>)
    mockedLoadRelationship.mockResolvedValue(
      makeLoadedRelationship({
        health: 'manager',
        input: {
          role: 'owner',
          userId: 'user_1',
          campaignId: 'camp_1',
          membershipId: 'mem_1',
          controlledCharacterId: null,
          controlledCharacter: { kind: 'absent' },
          controlledCharacterOpenParticipationCampaignId: null,
          userOpenParticipationsInCampaign: [],
          duplicateControlMembershipId: null,
        },
        participationState: 'staff',
      }),
    )

    await expect(
      loadCampaignOnboardingGate({ campaignId: 'camp_1', userId: 'user_1' }),
    ).resolves.toEqual({ kind: 'forbidden', reason: 'not_player' })
  })

  it('returns integrity_error for PC ready without active characters', async () => {
    mockedFindCampaign.mockResolvedValue({
      id: 'camp_1',
      identity: { name: 'Broken Campaign' },
    } as Awaited<ReturnType<typeof findCampaignById>>)
    mockedLoadRelationship.mockResolvedValue(
      makeLoadedRelationship({
        health: 'ready',
        pcCharacterIds: [],
        input: {
          role: 'pc',
          userId: 'user_1',
          campaignId: 'camp_1',
          membershipId: 'mem_1',
          controlledCharacterId: 'char_1',
          controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
          controlledCharacterOpenParticipationCampaignId: 'camp_1',
          userOpenParticipationsInCampaign: [],
          duplicateControlMembershipId: null,
        },
      }),
    )

    await expect(
      loadCampaignOnboardingGate({ campaignId: 'camp_1', userId: 'user_1' }),
    ).resolves.toEqual({
      kind: 'integrity_error',
      reason: 'ready_pc_without_active_character',
    })
  })

  it('returns eligible reconnect with stale controlled character id', async () => {
    mockedFindCampaign.mockResolvedValue({
      id: 'camp_1',
      identity: { name: 'Reconnect Campaign' },
    } as Awaited<ReturnType<typeof findCampaignById>>)
    mockedLoadRelationship.mockResolvedValue(
      makeLoadedRelationship({
        health: 'repair.control_without_participation',
        input: {
          role: 'pc',
          userId: 'user_1',
          campaignId: 'camp_1',
          membershipId: 'mem_1',
          controlledCharacterId: 'char_stale',
          controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
          controlledCharacterOpenParticipationCampaignId: null,
          userOpenParticipationsInCampaign: [],
          duplicateControlMembershipId: null,
        },
        viewerState: {
          viewerState: { kind: 'control_stale', characterId: 'char_stale' },
        },
      }),
    )

    await expect(
      loadCampaignOnboardingGate({ campaignId: 'camp_1', userId: 'user_1' }),
    ).resolves.toEqual({
      kind: 'eligible',
      campaignId: 'camp_1',
      membershipId: 'mem_1',
      mode: 'reconnect',
      characterId: 'char_stale',
    })
  })
})
