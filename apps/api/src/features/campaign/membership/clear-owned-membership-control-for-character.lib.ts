import type { WithMongoSession } from '../../../lib/mongo-session'
import { CampaignMembershipModel } from '../campaign-membership.model'

/** Clears control only where this user still stores this character id. */
export async function clearOwnedMembershipControlForCharacter(
  userId: string,
  characterId: string,
  options?: WithMongoSession,
): Promise<number> {
  const result = await CampaignMembershipModel.updateMany(
    { userId, controlledCharacterId: characterId },
    { $set: { controlledCharacterId: null } },
  ).session(options?.session ?? null)

  return result.modifiedCount
}
