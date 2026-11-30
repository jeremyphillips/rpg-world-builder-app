import {
  resolvedDisplayName,
  type ResolvedDisplayName,
} from '../../primitives/identity/resolved-display-name'
import { identityResolved } from '../../primitives/identity/identity-resolution'
import type { IdentityResolution } from '../../primitives/identity/identity-resolution'
import {
  readRegisteredIdentity,
  type RegisteredIdentityResolution,
} from '../preset-family/read-registered-identity'
import type {
  RegisteredDefinitionKey,
  StoredMechanicalIdentityFields,
} from '../preset-family/mechanical-definition-registry'

export type OverrideNameFields = {
  nameOverride?: string
}

function applyOverride(
  resolved: RegisteredIdentityResolution,
  override: string | undefined,
): ResolvedDisplayName {
  if (override) {
    return resolvedDisplayName({
      name: override,
      defaultName: resolved.defaultLabel,
      source: 'override',
      identityStatus: resolved.identityStatus,
    })
  }
  return resolvedDisplayName({
    name: resolved.defaultLabel,
    defaultName: resolved.defaultLabel,
    source: resolved.source,
    identityStatus: resolved.identityStatus,
  })
}

export function resolveRegisteredDefinitionDisplayName(
  key: RegisteredDefinitionKey,
  fields: StoredMechanicalIdentityFields,
  override?: string,
): ResolvedDisplayName {
  const resolved = readRegisteredIdentity(key, fields)
  return applyOverride(resolved, override?.trim() || undefined)
}

export function resolveAuthoredDisplayName(value: string | undefined): ResolvedDisplayName {
  const trimmed = value?.trim()
  if (trimmed) {
    return resolvedDisplayName({
      name: trimmed,
      source: 'authored',
      identityStatus: identityResolved('authored'),
    })
  }
  return resolvedDisplayName({
    name: '',
    source: 'incomplete',
    identityStatus: { status: 'incomplete' },
  })
}

export function resolveReferenceDisplayName(args: {
  status: 'resolved' | 'pending' | 'missing'
  name?: string
}): ResolvedDisplayName {
  if (args.status === 'resolved' && args.name) {
    return resolvedDisplayName({
      name: args.name,
      source: 'reference',
      identityStatus: identityResolved('reference'),
    })
  }
  if (args.status === 'pending') {
    return resolvedDisplayName({
      name: '',
      source: 'incomplete',
      identityStatus: { status: 'pending-reference' },
    })
  }
  return resolvedDisplayName({
    name: 'Unresolved reference',
    defaultName: 'Unresolved reference',
    source: 'unresolved-reference',
    identityStatus: { status: 'unresolved-reference' },
  })
}

export function resolveLabeledDefinitionDisplayName(label: string): ResolvedDisplayName {
  const trimmed = label.trim()
  return resolvedDisplayName({
    name: trimmed,
    source: 'definition',
    identityStatus: identityResolved('definition'),
  })
}

export function resolveGrantDefinitionDisplayName(
  grantLabel: string,
  override?: string,
): ResolvedDisplayName {
  const basis = identityResolved('grant')
  if (override?.trim()) {
    return resolvedDisplayName({
      name: override.trim(),
      defaultName: grantLabel,
      source: 'override',
      identityStatus: basis,
    })
  }
  return resolvedDisplayName({
    name: grantLabel,
    source: 'definition',
    identityStatus: basis,
  })
}

export function publishAllowsIdentity(identityStatus: IdentityResolution): boolean {
  return identityStatus.status === 'resolved'
}
