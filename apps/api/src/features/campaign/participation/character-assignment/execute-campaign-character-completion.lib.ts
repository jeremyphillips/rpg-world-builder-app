import type { ClientSession } from 'mongoose'

import { areMongoTransactionsEnabled, runInTransaction } from '../../../../lib/mongo-transaction'
import { CampaignMembershipModel } from '../../campaign-membership.model'
import { warnCampaignOnboardingInviteAuditFailed } from '../../campaign-onboarding-observability.lib'
import { markInviteCompleted } from '../../../campaign-invite'
import { publishCampaignInviteCompletedNotification } from '../../../notification'
import { createPcRecord, deletePcForUser } from '../../../character'
import { assignControlledPcToCampaignMember } from '../assign-controlled-pc.service'
import {
  deleteAllParticipationsForCharacter,
  detachOpenParticipation,
} from '../campaign-character-participation.repository'
import type { CharacterAssignmentWriteReceipt } from './character-assignment-write-receipt'

export type CampaignCharacterCompletionInvitePolicy = {
  linkedInviteId?: string | null
  completedByUserId?: string
}

async function notifyInviteCompletedBestEffort(input: {
  inviteId: string
  completedByUserId: string
  characterId: string
}): Promise<void> {
  try {
    await publishCampaignInviteCompletedNotification(input)
  } catch (error) {
    console.error('Failed to publish campaign invite completed notification.', error)
  }
}

export async function compensateCharacterCompletionFromReceipt({
  receipt,
  campaignId,
  membershipId,
  userId,
}: {
  receipt: CharacterAssignmentWriteReceipt
  campaignId: string
  membershipId: string
  userId?: string
}): Promise<void> {
  if (receipt.addedControl) {
    await CampaignMembershipModel.updateOne(
      { _id: membershipId },
      { $set: { controlledCharacterId: null } },
    )
  }

  if (receipt.createdCharacter && userId) {
    await deleteAllParticipationsForCharacter(receipt.characterId)
    await deletePcForUser(receipt.characterId, userId)
    return
  }

  if (receipt.addedControl) {
    await detachOpenParticipation({ campaignId, characterId: receipt.characterId })
  }
}

async function executeCharacterCompletionWrites({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
  invitePolicy,
  session,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId: string | null
  invitePolicy: CampaignCharacterCompletionInvitePolicy
  session?: ClientSession
}): Promise<void> {
  await assignControlledPcToCampaignMember({
    campaignId,
    membershipId,
    characterId,
    expectedControlledCharacterId,
    session,
  })

  if (!invitePolicy.linkedInviteId) return

  const completed = await markInviteCompleted(
    invitePolicy.linkedInviteId,
    characterId,
    new Date(),
    { session },
  )
  if (!completed) {
    warnCampaignOnboardingInviteAuditFailed({
      campaignId,
      linkedInviteId: invitePolicy.linkedInviteId,
      characterId,
    })
    return
  }

  if (invitePolicy.completedByUserId) {
    void notifyInviteCompletedBestEffort({
      inviteId: invitePolicy.linkedInviteId,
      completedByUserId: invitePolicy.completedByUserId,
      characterId,
    })
  }
}

async function runCharacterCompletionAtomically({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
  invitePolicy,
  receipt,
  compensate,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId: string | null
  invitePolicy: CampaignCharacterCompletionInvitePolicy
  receipt: CharacterAssignmentWriteReceipt
  compensate?: (receipt: CharacterAssignmentWriteReceipt) => Promise<void>
}): Promise<CharacterAssignmentWriteReceipt> {
  const markedInviteCompleted = Boolean(invitePolicy.linkedInviteId)

  if (areMongoTransactionsEnabled()) {
    await runInTransaction(async (session) => {
      await executeCharacterCompletionWrites({
        campaignId,
        membershipId,
        characterId,
        expectedControlledCharacterId,
        invitePolicy,
        session,
      })
    })
    return { ...receipt, addedControl: true, markedInviteCompleted }
  }

  try {
    await executeCharacterCompletionWrites({
      campaignId,
      membershipId,
      characterId,
      expectedControlledCharacterId,
      invitePolicy,
    })
    return { ...receipt, addedControl: true, markedInviteCompleted }
  } catch (err) {
    await compensate?.({ ...receipt, addedControl: true, markedInviteCompleted: false })
    throw err
  }
}

export async function executeExistingCharacterCompletion({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
  invitePolicy,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId: string | null
  invitePolicy: CampaignCharacterCompletionInvitePolicy
}): Promise<CharacterAssignmentWriteReceipt> {
  const receipt: CharacterAssignmentWriteReceipt = {
    characterId,
    createdCharacter: false,
    addedControl: false,
    markedInviteCompleted: false,
  }

  return runCharacterCompletionAtomically({
    campaignId,
    membershipId,
    characterId,
    expectedControlledCharacterId,
    invitePolicy,
    receipt,
    compensate: (failedReceipt) =>
      compensateCharacterCompletionFromReceipt({
        receipt: failedReceipt,
        campaignId,
        membershipId,
      }),
  })
}

export async function executeNewCharacterCompletion({
  campaignId,
  membershipId,
  userId,
  parsedInput,
  expectedControlledCharacterId,
  invitePolicy,
}: {
  campaignId: string
  membershipId: string
  userId: string
  parsedInput: Parameters<typeof createPcRecord>[0]
  expectedControlledCharacterId: string | null
  invitePolicy: CampaignCharacterCompletionInvitePolicy
}): Promise<{ characterId: string }> {
  if (areMongoTransactionsEnabled()) {
    return runInTransaction(async (session) => {
      const character = await createPcRecord(parsedInput, userId, { session })
      await executeCharacterCompletionWrites({
        campaignId,
        membershipId,
        characterId: character.id,
        expectedControlledCharacterId,
        invitePolicy,
        session,
      })
      return { characterId: character.id }
    })
  }

  const character = await createPcRecord(parsedInput, userId)
  const receipt: CharacterAssignmentWriteReceipt = {
    characterId: character.id,
    createdCharacter: true,
    addedControl: false,
    markedInviteCompleted: false,
  }

  try {
    await executeCharacterCompletionWrites({
      campaignId,
      membershipId,
      characterId: character.id,
      expectedControlledCharacterId,
      invitePolicy,
    })
  } catch (err) {
    await compensateCharacterCompletionFromReceipt({
      receipt: { ...receipt, addedControl: true },
      campaignId,
      membershipId,
      userId,
    })
    throw err
  }

  return { characterId: character.id }
}
