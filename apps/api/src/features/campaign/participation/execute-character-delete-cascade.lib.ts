import { HttpError } from '../../../lib/http-error'
import { areMongoTransactionsEnabled, runInTransaction } from '../../../lib/mongo-transaction'
import { deletePcForUser, findPcForUser } from '../../character/character.repository'
import { clearOwnedMembershipControlForCharacter } from '../membership/clear-owned-membership-control-for-character.lib'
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

  return runInTransaction(async (session) => {
    const character = await findPcForUser(characterId, userId, { session })
    if (!character) {
      return 'not_found'
    }

    await clearOwnedMembershipControlForCharacter(userId, characterId, { session })
    await deleteAllParticipationsForCharacter(characterId, { session })

    const deleted = await deletePcForUser(characterId, userId, { session })
    return deleted ? 'deleted' : 'not_found'
  })
}
