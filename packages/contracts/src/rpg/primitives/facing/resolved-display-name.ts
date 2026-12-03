export {
  DISPLAY_NAME_SOURCES,
  type DisplayNameSource,
  resolvedDisplayName,
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
  type ResolvedDisplayName,
  type ResolvedDisplayNameInput,
  ResolvedDisplayNameInputError,
} from '../identity/resolved-display-name'

const PUBLISH_ALLOWED_SOURCES = new Set<
  import('../identity/resolved-display-name').DisplayNameSource
>(['authored', 'override', 'definition', 'reference', 'family', 'recognized-preset'])

/** Whether stored identity is complete enough to publish. */
export function publishAllowsIdentity(identity: {
  source: import('../identity/resolved-display-name').DisplayNameSource
}): boolean {
  return PUBLISH_ALLOWED_SOURCES.has(identity.source)
}
