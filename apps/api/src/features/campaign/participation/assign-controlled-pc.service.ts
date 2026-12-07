import type { ClientSession } from 'mongoose'
import { isValidObjectId } from 'mongoose'

import { HttpError } from '../../../lib/http-error'
import { CampaignMembershipModel } from '../campaign-membership.model'
import { findPcForUser } from '../../character'
import { CharacterModel } from '../../character/character.model'
import {
  attachCharacterToCampaign,
  findOpenParticipationForCharacter,
} from './campaign-character-participation.repository'

type ControlledPcAssignmentContext = {
  membershipUserId: string
  existingParticipationCampaignId: string | null
}

function assertRelationshipWriteSession(
  session: ClientSession | undefined,
): asserts session is ClientSession {
  if (!session) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Campaign relationship writes require MongoDB transactions.',
    )
  }
}

/** Pins the character document into this transaction so concurrent deletes abort commit. */
async function touchOwnedPcForCampaignAssignment({
  characterId,
  userId,
  session,
}: {
  characterId: string
  userId: string
  session: ClientSession
}): Promise<void> {
  const result = await CharacterModel.updateOne(
    { _id: characterId, userId, characterType: 'pc' },
    { $currentDate: { updatedAt: true } },
  ).session(session)

  if (result.matchedCount !== 1) {
    throw HttpError.conflict('Character is no longer available for campaign assignment.')
  }
}

async function loadControlledPcAssignmentContext({
  campaignId,
  membershipId,
  characterId,
  session,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  session?: ClientSession
}): Promise<ControlledPcAssignmentContext> {
  const membership = await CampaignMembershipModel.findById(membershipId)
    .session(session ?? null)
    .lean()
  if (!membership || membership.campaignId !== campaignId) {
    throw new HttpError(404, 'not_found', 'Campaign membership not found.')
  }

  const character = await findPcForUser(characterId, membership.userId, { session })
  if (!character) {
    throw HttpError.badRequest('Character not found or not owned by this member.')
  }

  const existingParticipation = await findOpenParticipationForCharacter(characterId, { session })
  if (existingParticipation && existingParticipation.campaignId !== campaignId) {
    throw HttpError.badRequest('Character already participates in another campaign.')
  }

  const duplicateControl = await CampaignMembershipModel.findOne({
    campaignId,
    _id: { $ne: membershipId },
    $or: [{ controlledCharacterId: characterId }, { controlledCharacterIds: characterId }],
  })
    .session(session ?? null)
    .lean()
  if (duplicateControl) {
    throw HttpError.badRequest(
      'Character is already controlled by another member in this campaign.',
    )
  }

  return {
    membershipUserId: membership.userId,
    existingParticipationCampaignId: existingParticipation?.campaignId ?? null,
  }
}

export async function setControlledCharacterOnMembership({
  membershipId,
  characterId,
  session,
}: {
  membershipId: string
  characterId: string
  session?: ClientSession
}): Promise<boolean> {
  if (!isValidObjectId(membershipId)) return false

  const result = await CampaignMembershipModel.updateOne(
    { _id: membershipId, controlledCharacterId: { $ne: characterId } },
    { $set: { controlledCharacterId: characterId } },
  ).session(session ?? null)

  return result.matchedCount === 1
}

export async function setControlledCharacterOnMembershipWhenPreImage({
  membershipId,
  characterId,
  expectedControlledCharacterId,
  session,
}: {
  membershipId: string
  characterId: string
  /** `null` matches an unset control slot for initial assign and participation-without-control repair. */
  expectedControlledCharacterId: string | null
  session?: ClientSession
}): Promise<boolean> {
  if (!isValidObjectId(membershipId)) return false

  const result = await CampaignMembershipModel.updateOne(
    { _id: membershipId, controlledCharacterId: expectedControlledCharacterId },
    { $set: { controlledCharacterId: characterId } },
  ).session(session ?? null)

  return result.matchedCount === 1
}

/** @deprecated Prefer `setControlledCharacterOnMembership`. */
export const addControlledCharacterToMembership = setControlledCharacterOnMembership

export async function assignControlledPcToCampaignMember({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
  session,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId?: string | null
  session?: ClientSession
}): Promise<void> {
  assertRelationshipWriteSession(session)

  if (!isValidObjectId(membershipId) || !isValidObjectId(characterId)) {
    throw HttpError.badRequest('Invalid membership or character id.')
  }

  const assignmentContext = await loadControlledPcAssignmentContext({
    campaignId,
    membershipId,
    characterId,
    session,
  })

  const joinedAt = new Date().toISOString()

  await touchOwnedPcForCampaignAssignment({
    characterId,
    userId: assignmentContext.membershipUserId,
    session,
  })

  if (!assignmentContext.existingParticipationCampaignId) {
    await attachCharacterToCampaign({ campaignId, characterId, joinedAt, session })
  }

  await touchOwnedPcForCampaignAssignment({
    characterId,
    userId: assignmentContext.membershipUserId,
    session,
  })

  const controlApplied =
    expectedControlledCharacterId === undefined
      ? await setControlledCharacterOnMembership({ membershipId, characterId, session })
      : await setControlledCharacterOnMembershipWhenPreImage({
          membershipId,
          characterId,
          expectedControlledCharacterId,
          session,
        })

  if (!controlApplied) {
    throw HttpError.conflict('Campaign membership control precondition no longer matches.')
  }
}
