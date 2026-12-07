import path from 'node:path'
import { describe, it } from 'vitest'

import { createApiEslintGuardHarness } from '../../../test/eslint-guard-harness'

const harness = createApiEslintGuardHarness()

describe('campaign relationship model import guard', () => {
  it('rejects direct membership model imports outside owning modules', async () => {
    await harness.expectRestrictedImport(
      `import { CampaignMembershipModel } from '../campaign/campaign-membership.model'`,
      path.join('src/features/conversation/direct-message-campaign-context.lib.ts'),
      true,
    )
  })

  it('allows membership repository imports for read surfaces', async () => {
    await harness.expectRestrictedImport(
      `import { listMembershipCampaignIdsForUser } from '../campaign/membership/campaign-membership.repository'`,
      path.join('src/features/conversation/direct-message-campaign-context.lib.ts'),
      false,
    )
  })

  it('rejects direct participation model imports outside repository', async () => {
    await harness.expectRestrictedImport(
      `import { CampaignCharacterParticipationModel } from '../campaign/participation/campaign-character-participation.model'`,
      path.join('src/middleware/require-role.ts'),
      true,
    )
  })

  it('rejects direct invite model imports outside repository', async () => {
    await harness.expectRestrictedImport(
      `import { CampaignInviteModel } from '../campaign-invite/campaign-invite.model'`,
      path.join('src/features/admin/admin-user-summary.service.ts'),
      true,
    )
  })
})
