import { describe, expect, it } from 'vitest'

import {
  planMembershipControlMigration,
  resolveCompletedInviteMigrationStatus,
} from './migrate-control'

describe('planMembershipControlMigration', () => {
  const base = {
    campaignId: 'camp_1',
    userId: 'user_1',
  }

  it('maps empty array to null', () => {
    const plan = planMembershipControlMigration([
      { membershipId: 'm1', ...base, controlledCharacterIds: [] },
    ])
    expect(plan).toEqual({
      kind: 'ok',
      memberships: [{ membershipId: 'm1', controlledCharacterId: null }],
    })
  })

  it('aborts on two ids', () => {
    const row = { membershipId: 'm1', ...base, controlledCharacterIds: ['a', 'b'] }
    const plan = planMembershipControlMigration([row])
    expect(plan).toMatchObject({ kind: 'abort', reason: 'multiple_control_ids' })
  })
})

describe('resolveCompletedInviteMigrationStatus', () => {
  it('revokes when slot is occupied', () => {
    expect(
      resolveCompletedInviteMigrationStatus({
        invite: {
          inviteId: 'inv_1',
          campaignId: 'camp_1',
          normalizedEmail: 'player@example.com',
          status: 'completed',
        },
        slotOccupantsForEmail: [{ normalizedEmail: 'player@example.com', status: 'accepted' }],
        membershipSourceInviteIds: new Set(['inv_1']),
      }),
    ).toBe('revoked')
  })
})
