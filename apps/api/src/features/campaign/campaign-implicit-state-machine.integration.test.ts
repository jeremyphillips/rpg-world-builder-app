import { afterEach, describe, expect, it, vi } from 'vitest'

import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import * as vocabulary from '../vocabulary'
import { CampaignModel } from './campaign.model'
import { CampaignMembershipModel } from './campaign-membership.model'
import { persistCreatedCampaign } from './create-campaign-persistence.lib'

useIntegrationDb()

describe('campaign create implicit state machine proofs (R9)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps owner membership when rollback campaign delete fails after membership insert', async () => {
    const owner = await makeTestUser({ email: 'r9-rollback-fail@example.com' })

    vi.spyOn(vocabulary, 'writeInitialMechanics').mockRejectedValueOnce(
      new Error('injected mechanics failure'),
    )
    vi.spyOn(CampaignModel, 'deleteOne').mockRejectedValueOnce(
      new Error('injected campaign delete failure'),
    )

    await expect(
      persistCreatedCampaign({ name: 'R9 Rollback Fail Campaign' }, owner.id),
    ).rejects.toThrow()

    const memberships = await CampaignMembershipModel.find({ userId: owner.id }).lean()
    expect(memberships).toHaveLength(1)
    expect(memberships[0]?.campaignRole).toBe('owner')

    const campaignId = memberships[0]?.campaignId
    expect(campaignId).toBeTruthy()
    const campaign = await CampaignModel.findById(campaignId).lean()
    expect(campaign).not.toBeNull()
  })
})
