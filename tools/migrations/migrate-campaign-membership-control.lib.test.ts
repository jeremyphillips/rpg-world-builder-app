import { describe, expect, it } from 'vitest'

import {
  planMembershipControlMigration,
  resolveCompletedInviteMigrationStatus,
} from './migrate-campaign-membership-control.lib'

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

  it('maps one id to singular field', () => {
    const plan = planMembershipControlMigration([
      { membershipId: 'm1', ...base, controlledCharacterIds: ['char_a'] },
    ])
    expect(plan).toEqual({
      kind: 'ok',
      memberships: [{ membershipId: 'm1', controlledCharacterId: 'char_a' }],
    })
  })

  it('aborts on two ids', () => {
    const row = { membershipId: 'm1', ...base, controlledCharacterIds: ['a', 'b'] }
    const plan = planMembershipControlMigration([row])
    expect(plan).toMatchObject({ kind: 'abort', reason: 'multiple_control_ids' })
  })

  it('aborts on duplicate control across memberships', () => {
    const plan = planMembershipControlMigration([
      { membershipId: 'm1', ...base, userId: 'u1', controlledCharacterIds: ['char_shared'] },
      { membershipId: 'm2', ...base, userId: 'u2', controlledCharacterIds: ['char_shared'] },
    ])
    expect(plan).toMatchObject({ kind: 'abort', reason: 'duplicate_control_across_memberships' })
  })
})

describe('resolveCompletedInviteMigrationStatus', () => {
  const invite = {
    inviteId: 'inv_1',
    campaignId: 'camp_1',
    normalizedEmail: 'player@example.com',
    status: 'completed',
  }

  it('becomes accepted when no slot collision and membership references invite', () => {
    expect(
      resolveCompletedInviteMigrationStatus({
        invite,
        slotOccupantsForEmail: [],
        membershipSourceInviteIds: new Set(['inv_1']),
      }),
    ).toBe('accepted')
  })

  it('becomes revoked when another pending/accepted row occupies the email slot', () => {
    expect(
      resolveCompletedInviteMigrationStatus({
        invite,
        slotOccupantsForEmail: [{ normalizedEmail: 'player@example.com', status: 'accepted' }],
        membershipSourceInviteIds: new Set(['inv_1']),
      }),
    ).toBe('revoked')
  })

  it('becomes revoked when no membership names the invite', () => {
    expect(
      resolveCompletedInviteMigrationStatus({
        invite,
        slotOccupantsForEmail: [],
        membershipSourceInviteIds: new Set(),
      }),
    ).toBe('revoked')
  })
})
