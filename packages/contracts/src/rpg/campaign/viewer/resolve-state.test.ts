import { describe, expect, it } from 'vitest'

import { resolveCampaignViewerStateFromRelationship } from './resolve-state'
import type { CampaignMemberRelationshipInput } from '../membership/health'
import { resolveCampaignViewerStateFromHealth } from '../membership/policies'

const baseRelationshipInput = (
  overrides: Partial<CampaignMemberRelationshipInput> = {},
): CampaignMemberRelationshipInput => ({
  role: 'pc',
  userId: 'user_1',
  campaignId: 'camp_1',
  membershipId: 'mem_1',
  controlledCharacterId: null,
  controlledCharacter: { kind: 'absent' },
  controlledCharacterOpenParticipationCampaignId: null,
  userOpenParticipationsInCampaign: [],
  duplicateControlMembershipId: null,
  ...overrides,
})

describe('resolveCampaignViewerStateFromRelationship', () => {
  it('returns ready for healthy pc membership', () => {
    const result = resolveCampaignViewerStateFromRelationship({
      ...baseRelationshipInput({
        controlledCharacterId: 'char_1',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        controlledCharacterOpenParticipationCampaignId: 'camp_1',
        userOpenParticipationsInCampaign: [
          {
            characterId: 'char_1',
            ownerUserId: 'user_1',
            openParticipationCampaignId: 'camp_1',
          },
        ],
      }),
      userOwnedOpenParticipationCharacterIds: ['char_1'],
    })
    expect(result.viewerState).toEqual({ kind: 'ready' })
  })

  it('returns membership_integrity for duplicate control', () => {
    const result = resolveCampaignViewerStateFromRelationship({
      ...baseRelationshipInput({
        controlledCharacterId: 'char_1',
        controlledCharacter: { kind: 'present', exists: true, ownerUserId: 'user_1' },
        duplicateControlMembershipId: 'mem_other',
      }),
      userOwnedOpenParticipationCharacterIds: [],
    })
    expect(result.viewerState).toEqual({
      kind: 'membership_integrity',
      health: 'integrity.duplicate_control',
    })
  })
})

describe('resolveCampaignViewerStateFromHealth', () => {
  it('returns ready when health is ready', () => {
    expect(
      resolveCampaignViewerStateFromHealth({
        health: 'ready',
        controlledCharacterId: 'char_1',
        userOwnedOpenParticipationCharacterIds: ['char_1'],
      }).viewerState,
    ).toEqual({ kind: 'ready' })
  })

  it('returns onboarding_incomplete when awaiting assignment', () => {
    const result = resolveCampaignViewerStateFromHealth({
      health: 'awaiting_assignment',
      controlledCharacterId: null,
      userOwnedOpenParticipationCharacterIds: [],
    })
    expect(result.viewerState).toEqual({ kind: 'onboarding_incomplete' })
    expect(result.recoveryReason).toBe('no_controlled_character')
  })
})
