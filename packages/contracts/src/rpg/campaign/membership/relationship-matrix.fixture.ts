import { describe, expect, it } from 'vitest'

import type { CampaignOnboardingAccessResult } from '../onboarding/resolve-access'
import type { CampaignViewerState } from '../viewer/resolve-state'
import type { CampaignMemberRelationshipInput } from './health'
import { resolveCampaignMemberRelationship } from './health'
import {
  resolveCampaignOnboardingAccessFromHealth,
  resolveCampaignOverviewMemberOnboardingStateFromHealth,
  resolveCampaignViewerParticipationFromHealth,
  resolveCampaignViewerStateFromHealth,
} from './policies'

type MatrixRow = {
  name: string
  input: CampaignMemberRelationshipInput
  health: ReturnType<typeof resolveCampaignMemberRelationship>['health']
  participation: ReturnType<typeof resolveCampaignViewerParticipationFromHealth>
  onboardingOverview: ReturnType<typeof resolveCampaignOverviewMemberOnboardingStateFromHealth>
  pcCharacterIds: readonly string[]
  viewerStateKind: CampaignViewerState['kind']
  onboardingAccess: CampaignOnboardingAccessResult
}

const FORBIDDEN_INTEGRITY: CampaignOnboardingAccessResult = {
  kind: 'forbidden',
  reason: 'membership_invalid',
}
const FORBIDDEN_NOT_PLAYER: CampaignOnboardingAccessResult = {
  kind: 'forbidden',
  reason: 'not_player',
}
const VIEWER_MEMBERSHIP_INTEGRITY = 'membership_integrity' as const

const campaignId = 'camp_1'
const userId = 'user_pc'
const membershipId = 'mem_1'
const characterA = 'char_a'
const characterB = 'char_b'
const otherUser = 'user_other'
const duplicateMembershipId = 'mem_dup'

function baseInput(
  overrides: Partial<CampaignMemberRelationshipInput> = {},
): CampaignMemberRelationshipInput {
  return {
    role: 'pc',
    userId,
    campaignId,
    membershipId,
    controlledCharacterId: null,
    controlledCharacter: { kind: 'absent' },
    controlledCharacterOpenParticipationCampaignId: null,
    userOpenParticipationsInCampaign: [],
    duplicateControlMembershipId: null,
    ...overrides,
  }
}

function characterPresent(ownerUserId: string | null, exists = true) {
  return { kind: 'present' as const, exists, ownerUserId }
}

const MATRIX: MatrixRow[] = [
  {
    name: 'integrity.duplicate_control',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
      duplicateControlMembershipId: duplicateMembershipId,
    }),
    health: 'integrity.duplicate_control',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.missing_character',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId, false),
    }),
    health: 'integrity.missing_character',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.unowned_character',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(otherUser),
    }),
    health: 'integrity.unowned_character',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.cross_campaign',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
      controlledCharacterOpenParticipationCampaignId: 'camp_other',
    }),
    health: 'integrity.cross_campaign',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.multiple_participations',
    input: baseInput({
      userOpenParticipationsInCampaign: [
        { characterId: 'char_1', ownerUserId: userId, openParticipationCampaignId: campaignId },
        { characterId: 'char_2', ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'integrity.multiple_participations',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.disjoint',
    input: baseInput({
      controlledCharacterId: 'char_control',
      controlledCharacter: characterPresent(userId),
      controlledCharacterOpenParticipationCampaignId: campaignId,
      userOpenParticipationsInCampaign: [
        { characterId: 'char_other', ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'integrity.disjoint',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_INTEGRITY,
  },
  {
    name: 'integrity.control_on_non_pc (control id)',
    input: baseInput({
      role: 'owner',
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
    }),
    health: 'integrity.control_on_non_pc',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_NOT_PLAYER,
  },
  {
    name: 'integrity.control_on_non_pc (owned participation)',
    input: baseInput({
      role: 'observer',
      userOpenParticipationsInCampaign: [
        { characterId: characterA, ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'integrity.control_on_non_pc',
    participation: 'invalid',
    onboardingOverview: 'membership_integrity',
    pcCharacterIds: [],
    viewerStateKind: VIEWER_MEMBERSHIP_INTEGRITY,
    onboardingAccess: FORBIDDEN_NOT_PLAYER,
  },
  {
    name: 'repair.participation_without_control',
    input: baseInput({
      userOpenParticipationsInCampaign: [
        { characterId: characterA, ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'repair.participation_without_control',
    participation: 'invalid',
    onboardingOverview: 'membership_repair',
    pcCharacterIds: [],
    viewerStateKind: 'participation_missing',
    onboardingAccess: { kind: 'eligible', mode: 'reconnect', characterId: characterA },
  },
  {
    name: 'repair.control_without_participation',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
    }),
    health: 'repair.control_without_participation',
    participation: 'invalid',
    onboardingOverview: 'membership_repair',
    pcCharacterIds: [],
    viewerStateKind: 'control_stale',
    onboardingAccess: { kind: 'eligible', mode: 'reconnect', characterId: characterA },
  },
  {
    name: 'awaiting_assignment',
    input: baseInput(),
    health: 'awaiting_assignment',
    participation: 'onboarding_incomplete',
    onboardingOverview: 'onboarding_incomplete',
    pcCharacterIds: [],
    viewerStateKind: 'onboarding_incomplete',
    onboardingAccess: { kind: 'eligible', mode: 'initial' },
  },
  {
    name: 'ready',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
      controlledCharacterOpenParticipationCampaignId: campaignId,
      userOpenParticipationsInCampaign: [
        { characterId: characterA, ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'ready',
    participation: 'active',
    onboardingOverview: 'character_added',
    pcCharacterIds: [characterA],
    viewerStateKind: 'ready',
    onboardingAccess: { kind: 'complete', characterId: characterA },
  },
  {
    name: 'ready (dual controlled PCs)',
    input: baseInput({
      controlledCharacterId: characterA,
      controlledCharacter: characterPresent(userId),
      controlledCharacterOpenParticipationCampaignId: campaignId,
      userOpenParticipationsInCampaign: [
        { characterId: characterA, ownerUserId: userId, openParticipationCampaignId: campaignId },
        { characterId: characterB, ownerUserId: userId, openParticipationCampaignId: campaignId },
      ],
    }),
    health: 'ready',
    participation: 'active',
    onboardingOverview: 'character_added',
    pcCharacterIds: [characterA, characterB],
    viewerStateKind: 'ready',
    onboardingAccess: { kind: 'complete', characterId: characterA },
  },
  {
    name: 'manager',
    input: baseInput({ role: 'owner', userId: 'user_owner' }),
    health: 'manager',
    participation: 'staff',
    onboardingOverview: undefined,
    pcCharacterIds: [],
    viewerStateKind: 'ready',
    onboardingAccess: FORBIDDEN_NOT_PLAYER,
  },
  {
    name: 'observer',
    input: baseInput({ role: 'observer', userId: 'user_obs' }),
    health: 'observer',
    participation: 'observer',
    onboardingOverview: undefined,
    pcCharacterIds: [],
    viewerStateKind: 'ready',
    onboardingAccess: FORBIDDEN_NOT_PLAYER,
  },
]

export function describeCampaignMemberRelationshipMatrix(): void {
  describe.each(MATRIX)('$name', (row) => {
    it('matches health, policies, and pcCharacterIds', () => {
      const relationship = resolveCampaignMemberRelationship(row.input)
      expect(relationship.health).toBe(row.health)
      expect(relationship.pcCharacterIds).toEqual(row.pcCharacterIds)

      const ownedIds = row.input.userOpenParticipationsInCampaign
        .filter((p) => p.ownerUserId === row.input.userId)
        .map((p) => p.characterId)

      expect(resolveCampaignViewerParticipationFromHealth(relationship.health)).toBe(
        row.participation,
      )
      expect(resolveCampaignOverviewMemberOnboardingStateFromHealth(relationship.health)).toBe(
        row.onboardingOverview,
      )
      expect(
        resolveCampaignViewerStateFromHealth({
          health: relationship.health,
          controlledCharacterId: row.input.controlledCharacterId,
          userOwnedOpenParticipationCharacterIds: ownedIds,
        }).viewerState.kind,
      ).toBe(row.viewerStateKind)

      expect(
        resolveCampaignOnboardingAccessFromHealth({
          role: row.input.role,
          relationship,
          controlledCharacterId: row.input.controlledCharacterId,
          userOwnedOpenParticipationCharacterIds: ownedIds,
        }),
      ).toEqual(row.onboardingAccess)
    })
  })
}
