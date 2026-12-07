export type LegacyMembershipControlRow = {
  membershipId: string
  campaignId: string
  userId: string
  controlledCharacterIds: string[]
}

export type MigratedMembershipControl = {
  membershipId: string
  controlledCharacterId: string | null
}

export type ControlMigrationAbort = {
  kind: 'abort'
  reason: 'multiple_control_ids' | 'duplicate_control_across_memberships'
  memberships: LegacyMembershipControlRow[]
}

export type ControlMigrationPlan =
  | { kind: 'ok'; memberships: MigratedMembershipControl[] }
  | ControlMigrationAbort

/** Derives singular control id from legacy array; aborts on invalid shapes. */
export function planMembershipControlMigration(
  rows: readonly LegacyMembershipControlRow[],
): ControlMigrationPlan {
  const migrated: MigratedMembershipControl[] = []
  const multiIdRows: LegacyMembershipControlRow[] = []

  for (const row of rows) {
    const ids = row.controlledCharacterIds ?? []
    if (ids.length > 1) {
      multiIdRows.push(row)
      continue
    }
    migrated.push({
      membershipId: row.membershipId,
      controlledCharacterId: ids.length === 1 ? ids[0]! : null,
    })
  }

  if (multiIdRows.length > 0) {
    return { kind: 'abort', reason: 'multiple_control_ids', memberships: multiIdRows }
  }

  const controlIdToMembership = new Map<string, string>()
  const duplicateRows: LegacyMembershipControlRow[] = []

  for (const row of rows) {
    const id = row.controlledCharacterIds?.[0]
    if (!id) continue
    const existing = controlIdToMembership.get(id)
    if (existing && existing !== row.membershipId) {
      duplicateRows.push(row, ...rows.filter((r) => r.membershipId === existing))
      continue
    }
    controlIdToMembership.set(id, row.membershipId)
  }

  if (duplicateRows.length > 0) {
    const unique = [...new Map(duplicateRows.map((r) => [r.membershipId, r])).values()]
    return {
      kind: 'abort',
      reason: 'duplicate_control_across_memberships',
      memberships: unique,
    }
  }

  return { kind: 'ok', memberships: migrated }
}

export type LegacyCompletedInviteRow = {
  inviteId: string
  campaignId: string
  normalizedEmail: string
  status: string
}

export type InviteSlotOccupant = {
  normalizedEmail: string
  status: 'pending' | 'accepted'
}

export function resolveCompletedInviteMigrationStatus({
  invite,
  slotOccupantsForEmail,
  membershipSourceInviteIds,
}: {
  invite: LegacyCompletedInviteRow
  slotOccupantsForEmail: readonly InviteSlotOccupant[]
  membershipSourceInviteIds: ReadonlySet<string>
}): 'accepted' | 'revoked' {
  const hasSlotCollision = slotOccupantsForEmail.some(
    (occupant) =>
      occupant.normalizedEmail === invite.normalizedEmail &&
      (occupant.status === 'pending' || occupant.status === 'accepted'),
  )
  if (hasSlotCollision) {
    return 'revoked'
  }
  if (membershipSourceInviteIds.has(invite.inviteId)) {
    return 'accepted'
  }
  return 'revoked'
}
