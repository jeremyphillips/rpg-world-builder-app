import type { ClientSession } from 'mongoose'

import { HttpError } from '../../../../lib/http-error'
import { areMongoTransactionsEnabled, runInTransaction } from '../../../../lib/mongo-transaction'
import { createPcRecord } from '../../../character'
import { assignControlledPcToCampaignMember } from '../assign-controlled-pc.service'

function assertRelationshipTransactionsEnabled(): void {
  if (!areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Campaign relationship writes require MongoDB transactions.',
    )
  }
}

async function executeCharacterCompletionWrites({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
  session,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId: string | null
  session: ClientSession
}): Promise<void> {
  await assignControlledPcToCampaignMember({
    campaignId,
    membershipId,
    characterId,
    expectedControlledCharacterId,
    session,
  })
}

export async function executeExistingCharacterCompletion({
  campaignId,
  membershipId,
  characterId,
  expectedControlledCharacterId,
}: {
  campaignId: string
  membershipId: string
  characterId: string
  expectedControlledCharacterId: string | null
}): Promise<void> {
  assertRelationshipTransactionsEnabled()

  await runInTransaction(async (session) => {
    await executeCharacterCompletionWrites({
      campaignId,
      membershipId,
      characterId,
      expectedControlledCharacterId,
      session,
    })
  })
}

export async function executeNewCharacterCompletion({
  campaignId,
  membershipId,
  userId,
  parsedInput,
  expectedControlledCharacterId,
}: {
  campaignId: string
  membershipId: string
  userId: string
  parsedInput: Parameters<typeof createPcRecord>[0]
  expectedControlledCharacterId: string | null
}): Promise<{ characterId: string }> {
  assertRelationshipTransactionsEnabled()

  return runInTransaction(async (session) => {
    const character = await createPcRecord(parsedInput, userId, { session })
    await executeCharacterCompletionWrites({
      campaignId,
      membershipId,
      characterId: character.id,
      expectedControlledCharacterId,
      session,
    })
    return { characterId: character.id }
  })
}
