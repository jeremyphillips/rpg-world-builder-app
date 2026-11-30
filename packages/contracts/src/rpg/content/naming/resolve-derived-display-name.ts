import {
  resolvedDisplayName,
  type ResolvedDisplayName,
} from '../../primitives/facing/resolved-display-name'
import type { DerivedNameBase, DerivedNameInput } from './derive-name-input'

function resolveBase(base: DerivedNameBase): ResolvedDisplayName {
  switch (base.kind) {
    case 'recognized-preset':
      return resolvedDisplayName(base.label, 'recognized-preset')
    case 'family':
      return resolvedDisplayName(base.label, 'family')
    case 'definition':
      return resolvedDisplayName(base.label, 'definition')
    case 'reference':
      if (base.status === 'resolved') return resolvedDisplayName(base.name, 'reference')
      if (base.status === 'pending') return resolvedDisplayName('', 'incomplete')
      return resolvedDisplayName('Unresolved reference', 'unresolved-reference')
    case 'unresolved-preset':
      return resolvedDisplayName(base.fallbackLabel, 'unresolved-preset')
    default:
      return resolvedDisplayName('', 'incomplete')
  }
}

/** Single precedence function for derived and override naming. */
export function resolveDerivedDisplayName(input: DerivedNameInput): ResolvedDisplayName {
  if (input.kind === 'override') {
    return resolvedDisplayName(input.name, 'override')
  }
  return resolveBase(input.base)
}
