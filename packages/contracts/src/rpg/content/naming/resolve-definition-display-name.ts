import {
  resolvedDisplayName,
  type ResolvedDisplayName,
} from '../../primitives/facing/resolved-display-name'

export { publishAllowsIdentity } from '../../primitives/facing/resolved-display-name'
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

function registeredIdentityDisplay(resolved: RegisteredIdentityResolution): ResolvedDisplayName {
  const label = resolved.defaultLabel
  switch (resolved.source) {
    case 'unresolved-definition':
      return resolvedDisplayName({ source: 'unresolved-definition', name: label })
    case 'unresolved-preset':
      return resolvedDisplayName({ source: 'unresolved-preset', name: label })
    case 'unresolved-family':
      return resolvedDisplayName({ source: 'unresolved-family', name: label })
    case 'definition':
      return resolvedDisplayName({ source: 'definition', name: label })
    case 'family':
      return resolvedDisplayName({ source: 'family', name: label })
    case 'recognized-preset':
      return resolvedDisplayName({ source: 'recognized-preset', name: label })
    default: {
      const _exhaustive: never = resolved.source
      return _exhaustive
    }
  }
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
    })
  }
  return registeredIdentityDisplay(resolved)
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
    return resolvedDisplayName({ name: trimmed, source: 'authored' })
  }
  return resolvedDisplayName({ source: 'incomplete' })
}

export function resolveAuthoredOverrideDisplayName(
  name: string,
  defaultName: string,
): ResolvedDisplayName {
  return resolvedDisplayName({
    name: name.trim(),
    defaultName: defaultName.trim(),
    source: 'override',
  })
}

export function resolveReferenceDisplayName(args: {
  status: 'resolved' | 'pending' | 'missing'
  name?: string
}): ResolvedDisplayName {
  if (args.status === 'resolved' && args.name) {
    return resolvedDisplayName({ name: args.name, source: 'reference' })
  }
  if (args.status === 'pending') {
    return resolvedDisplayName({ source: 'pending-reference' })
  }
  return resolvedDisplayName({ source: 'unresolved-reference' })
}

export function resolveLabeledDefinitionDisplayName(label: string): ResolvedDisplayName {
  return resolvedDisplayName({ name: label.trim(), source: 'definition' })
}

export function resolveGrantDefinitionDisplayName(
  grantLabel: string,
  override?: string,
): ResolvedDisplayName {
  if (override?.trim()) {
    return resolvedDisplayName({
      name: override.trim(),
      defaultName: grantLabel,
      source: 'override',
    })
  }
  return resolvedDisplayName({ name: grantLabel, source: 'definition' })
}
