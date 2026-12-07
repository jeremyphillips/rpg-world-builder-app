/**
 * Dev cleanup: remove legacy `campaign.invite.completed` notification rows.
 *
 * Run from repo root:
 *   pnpm exec tsx tools/migrations/delete-campaign-invite-completed-notifications.ts
 *
 * Requires MONGODB_URI (defaults to mongodb://127.0.0.1:27017/rpg).
 */
import mongoose from 'mongoose'

import { NotificationModel } from '../../apps/api/src/features/notification/notification.model'

const LEGACY_TYPE = 'campaign.invite.completed'

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/rpg'
  await mongoose.connect(uri)

  const result = await NotificationModel.deleteMany({ type: LEGACY_TYPE })

  console.log(`Deleted ${result.deletedCount ?? 0} notification row(s) with type "${LEGACY_TYPE}".`)

  await mongoose.disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
