/**
 * One-time dev migration: singular campaign membership control + completed invite cleanup.
 *
 * Run from repo root:
 *   pnpm exec tsx tools/migrations/migrate-campaign-membership-control.ts
 *
 * Requires MONGODB_URI (defaults to mongodb://127.0.0.1:27017/rpg).
 */
import mongoose from 'mongoose'

import { CampaignInviteModel } from '../../apps/api/src/features/campaign-invite/campaign-invite.model'
import { CampaignMembershipModel } from '../../apps/api/src/features/campaign/campaign-membership.model'
import {
  planMembershipControlMigration,
  resolveCompletedInviteMigrationStatus,
  type LegacyMembershipControlRow,
} from './migrate-campaign-membership-control.lib'

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/rpg'
  await mongoose.connect(uri)

  const membershipDocs = await CampaignMembershipModel.find({})
    .select('_id campaignId userId controlledCharacterIds controlledCharacterId')
    .lean<
      {
        _id: unknown
        campaignId: string
        userId: string
        controlledCharacterIds?: string[]
        controlledCharacterId?: string | null
      }[]
    >()

  const rows: LegacyMembershipControlRow[] = membershipDocs.map((doc) => ({
    membershipId: String(doc._id),
    campaignId: doc.campaignId,
    userId: doc.userId,
    controlledCharacterIds:
      doc.controlledCharacterIds ?? (doc.controlledCharacterId ? [doc.controlledCharacterId] : []),
  }))

  const plan = planMembershipControlMigration(rows)
  if (plan.kind === 'abort') {
    console.error(`Migration aborted: ${plan.reason}`)
    for (const membership of plan.memberships) {
      console.error(
        `  membership=${membership.membershipId} campaign=${membership.campaignId} ids=${membership.controlledCharacterIds.join(',')}`,
      )
    }
    await mongoose.disconnect()
    process.exitCode = 1
    return
  }

  // Use the native collection API so $unset of dropped schema paths is not
  // stripped by Mongoose strict mode.
  for (const migrated of plan.memberships) {
    await CampaignMembershipModel.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(migrated.membershipId) },
      {
        $set: { controlledCharacterId: migrated.controlledCharacterId },
        $unset: { controlledCharacterIds: '' },
      },
    )
  }

  const membershipsWithSourceInvite = await CampaignMembershipModel.find({
    sourceInviteId: { $ne: null },
  })
    .select('sourceInviteId')
    .lean<{ sourceInviteId?: string | null }[]>()
  const membershipSourceInviteIds = new Set(
    membershipsWithSourceInvite
      .map((row) => row.sourceInviteId)
      .filter((id): id is string => Boolean(id)),
  )

  const slotOccupants = await CampaignInviteModel.find({
    status: { $in: ['pending', 'accepted'] },
  })
    .select('normalizedEmail status')
    .lean<{ normalizedEmail: string; status: 'pending' | 'accepted' }[]>()

  const completedInvites = await CampaignInviteModel.find({ status: 'completed' })
    .select('_id campaignId normalizedEmail status')
    .lean<{ _id: unknown; campaignId: string; normalizedEmail: string; status: string }[]>()

  for (const invite of completedInvites) {
    const nextStatus = resolveCompletedInviteMigrationStatus({
      invite: {
        inviteId: String(invite._id),
        campaignId: invite.campaignId,
        normalizedEmail: invite.normalizedEmail,
        status: invite.status,
      },
      slotOccupantsForEmail: slotOccupants,
      membershipSourceInviteIds,
    })

    await CampaignInviteModel.collection.updateOne(
      { _id: invite._id },
      {
        $set: { status: nextStatus },
        $unset: { completedAt: '', completedCharacterId: '' },
      },
    )
  }

  // Clear leftover invite completion fields on rows that were already accepted
  // (or otherwise not status=completed) before this run.
  await CampaignInviteModel.collection.updateMany(
    {
      status: { $ne: 'completed' },
      $or: [{ completedAt: { $exists: true } }, { completedCharacterId: { $exists: true } }],
    },
    { $unset: { completedAt: '', completedCharacterId: '' } },
  )

  await CampaignMembershipModel.collection.createIndex(
    { campaignId: 1, controlledCharacterId: 1 },
    {
      unique: true,
      partialFilterExpression: { controlledCharacterId: { $type: 'string' } },
    },
  )

  console.log(
    `Migrated ${plan.memberships.length} memberships and ${completedInvites.length} completed invites.`,
  )

  await mongoose.disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
