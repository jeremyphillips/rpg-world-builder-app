import { HttpError } from '../../../lib/http-error'
import { areMongoTransactionsEnabled, runInTransaction } from '../../../lib/mongo-transaction'
import { deletePcForUser, findPcForUser } from '../../character/character.repository'
import { clearOwnedMembershipControlForCharacter } from '../membership/clear-owned-membership-control-for-character.lib'
import { markCharacterDeleteInFlight } from '../membership/character-relationship-write-flight.lib'
import { deleteAllParticipationsForCharacter } from './campaign-character-participation.repository'

function assertRelationshipTransactionsEnabled(): void {
  if (!areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Campaign relationship writes require MongoDB transactions.',
    )
  }
}

export async function executeCharacterDeleteCascadeForUser(
  characterId: string,
  userId: string,
): Promise<'deleted' | 'not_found'> {
  assertRelationshipTransactionsEnabled()

  const releaseDeleteInFlight = markCharacterDeleteInFlight(characterId)
  try {
    return await runInTransaction(async (session) => {
      const character = await findPcForUser(characterId, userId, { session })
      if (!character) {
        return 'not_found'
      }

      await clearOwnedMembershipControlForCharacter(userId, characterId, { session })

      const deleted = await deletePcForUser(characterId, userId, { session })
      if (!deleted) {
        return 'not_found'
      }

      await deleteAllParticipationsForCharacter(characterId, { session })
      await clearOwnedMembershipControlForCharacter(userId, characterId, { session })
      return 'deleted'
    })
  } finally {
    releaseDeleteInFlight()
  }
}
