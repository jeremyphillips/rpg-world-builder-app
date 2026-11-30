export type IdentityResolution =
  | { status: 'resolved'; basis: 'definition' }
  | { status: 'resolved'; basis: 'family' }
  | { status: 'resolved'; basis: 'recognized-preset' }
  | { status: 'resolved'; basis: 'flat-preset' }
  | { status: 'resolved'; basis: 'reference' }
  | { status: 'resolved'; basis: 'grant' }
  | { status: 'resolved'; basis: 'authored' }
  | { status: 'unresolved-definition' }
  | { status: 'unresolved-family' }
  | { status: 'unresolved-preset' }
  | { status: 'unresolved-reference' }
  | { status: 'pending-reference' }
  | { status: 'incomplete' }

export function identityResolved(
  basis: Extract<IdentityResolution, { status: 'resolved' }>['basis'],
): IdentityResolution {
  return { status: 'resolved', basis }
}

export function isResolvedIdentity(
  status: IdentityResolution,
): status is Extract<IdentityResolution, { status: 'resolved' }> {
  return status.status === 'resolved'
}
