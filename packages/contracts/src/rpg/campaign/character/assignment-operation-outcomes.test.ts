import { describe, expect, it } from 'vitest'

import { resolveCampaignCharacterAssignmentNavigationCharacterId } from './assignment-operation-outcomes'

describe('resolveCampaignCharacterAssignmentNavigationCharacterId', () => {
  it('maps terminal outcomes to navigation character ids', () => {
    expect(
      resolveCampaignCharacterAssignmentNavigationCharacterId({
        outcome: 'applied',
        campaignId: 'camp_1',
        characterId: 'char_new',
        transition: 'initial',
      }),
    ).toBe('char_new')

    expect(
      resolveCampaignCharacterAssignmentNavigationCharacterId({
        outcome: 'already_complete',
        campaignId: 'camp_1',
        currentCharacterId: 'char_ready',
      }),
    ).toBe('char_ready')
  })
})
