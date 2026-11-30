import {
  resolvedDisplayName,
  type ResolvedDisplayName,
} from '../../primitives/facing/resolved-display-name'

/** Trimmed non-empty string is authored; otherwise incomplete. */
export function resolveAuthoredName(value: string | undefined): ResolvedDisplayName {
  const trimmed = value?.trim()
  if (trimmed) return resolvedDisplayName(trimmed, 'authored')
  return resolvedDisplayName('', 'incomplete')
}
