import { describe, expect, it } from 'vitest'

import { resolveCampaignIdsForPcDeleteInvalidation } from './resolve-campaign-ids-for-pc-delete-invalidation'

describe('resolveCampaignIdsForPcDeleteInvalidation', () => {
  it('merges routing-context and cached campaign list matches', () => {
    const campaignIds = resolveCampaignIdsForPcDeleteInvalidation(
      'char-1',
      [
        {
          id: 'camp-controlled',
          controlledCharacterId: 'char-1',
          openControlledCharacterIds: [],
        } as never,
        {
          id: 'camp-open',
          controlledCharacterId: null,
          openControlledCharacterIds: ['char-1'],
        } as never,
      ],
      'camp-routing',
    )

    expect(campaignIds.sort()).toEqual(['camp-controlled', 'camp-open', 'camp-routing'].sort())
  })
})
