const RESOLVED_DISPLAY_NAME_BRAND: unique symbol = Symbol('ResolvedDisplayName')

type Branded<T> = T & { readonly [RESOLVED_DISPLAY_NAME_BRAND]: true }

export const DISPLAY_NAME_SOURCES = [
  'authored',
  'override',
  'recognized-preset',
  'family',
  'definition',
  'reference',
  'incomplete',
  'pending-reference',
  'unresolved-reference',
  'unresolved-preset',
  'unresolved-definition',
  'unresolved-family',
] as const

export type DisplayNameSource = (typeof DISPLAY_NAME_SOURCES)[number]

/** User-visible label when a reference-backed display name cannot be resolved. */
export const UNRESOLVED_REFERENCE_LABEL = 'Unresolved reference'

const PUBLISH_ALLOWS_IDENTITY_BY_SOURCE: Record<DisplayNameSource, boolean> = {
  authored: true,
  override: true,
  definition: true,
  reference: true,
  family: true,
  'recognized-preset': true,
  incomplete: false,
  'pending-reference': false,
  'unresolved-reference': false,
  'unresolved-preset': false,
  'unresolved-definition': false,
  'unresolved-family': false,
}

/** Whether stored identity is complete enough to publish. */
export function publishAllowsIdentity(identity: { source: DisplayNameSource }): boolean {
  return PUBLISH_ALLOWS_IDENTITY_BY_SOURCE[identity.source]
}

type NamedDisplayNameFields = {
  readonly name: string
  readonly defaultName: string
}

type IncompleteDisplayName = { readonly source: 'incomplete' }
type PendingReferenceDisplayName = { readonly source: 'pending-reference' }
type UnresolvedReferenceDisplayName = { readonly source: 'unresolved-reference' }
type UnresolvedDefinitionDisplayName = NamedDisplayNameFields & {
  readonly source: 'unresolved-definition'
}
type UnresolvedPresetDisplayName = NamedDisplayNameFields & { readonly source: 'unresolved-preset' }
type UnresolvedFamilyDisplayName = NamedDisplayNameFields & { readonly source: 'unresolved-family' }
type AuthoredDisplayName = NamedDisplayNameFields & { readonly source: 'authored' }
type OverrideDisplayName = NamedDisplayNameFields & { readonly source: 'override' }
type DefinitionDisplayName = NamedDisplayNameFields & { readonly source: 'definition' }
type ReferenceDisplayName = NamedDisplayNameFields & { readonly source: 'reference' }
type FamilyDisplayName = NamedDisplayNameFields & { readonly source: 'family' }
type RecognizedPresetDisplayName = NamedDisplayNameFields & { readonly source: 'recognized-preset' }

export type ResolvedDisplayName = Branded<
  | IncompleteDisplayName
  | PendingReferenceDisplayName
  | UnresolvedReferenceDisplayName
  | UnresolvedDefinitionDisplayName
  | UnresolvedPresetDisplayName
  | UnresolvedFamilyDisplayName
  | AuthoredDisplayName
  | OverrideDisplayName
  | DefinitionDisplayName
  | ReferenceDisplayName
  | FamilyDisplayName
  | RecognizedPresetDisplayName
>

export type ResolvedDisplayNameInput =
  | { source: 'incomplete' }
  | { source: 'pending-reference' }
  | { source: 'unresolved-reference' }
  | { source: 'unresolved-definition'; name?: string; defaultName?: string }
  | { source: 'unresolved-preset'; name: string; defaultName?: string }
  | { source: 'unresolved-family'; name: string; defaultName?: string }
  | { source: 'authored'; name: string; defaultName?: string }
  | { source: 'override'; name: string; defaultName: string }
  | { source: 'definition'; name: string; defaultName?: string }
  | { source: 'reference'; name: string; defaultName?: string }
  | { source: 'family'; name: string; defaultName?: string }
  | { source: 'recognized-preset'; name: string; defaultName?: string }

export class ResolvedDisplayNameInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ResolvedDisplayNameInputError'
  }
}

function namedFields(name: string, defaultName?: string): NamedDisplayNameFields {
  const trimmedName = name
  const trimmedDefault = (defaultName ?? name).trim()
  return {
    name: trimmedName,
    defaultName: trimmedDefault.length > 0 ? trimmedDefault : trimmedName,
  }
}

function brand(
  value: { readonly source: DisplayNameSource } & Record<string, string | undefined>,
): ResolvedDisplayName {
  return { ...value, [RESOLVED_DISPLAY_NAME_BRAND]: true } as ResolvedDisplayName
}

function buildResolvedDisplayName(input: ResolvedDisplayNameInput): ResolvedDisplayName {
  switch (input.source) {
    case 'incomplete': {
      const loose = input as Record<string, unknown>
      if (
        (typeof loose.name === 'string' && loose.name.trim()) ||
        (typeof loose.defaultName === 'string' && loose.defaultName.trim())
      ) {
        throw new ResolvedDisplayNameInputError('incomplete identity cannot carry a name')
      }
      return brand({ source: 'incomplete' })
    }
    case 'pending-reference':
      return brand({ source: 'pending-reference' })
    case 'unresolved-reference':
      return brand({ source: 'unresolved-reference' })
    case 'unresolved-definition': {
      const fields = namedFields(input.name ?? '', input.defaultName)
      return brand({ source: 'unresolved-definition', ...fields })
    }
    case 'unresolved-preset': {
      const fields = namedFields(input.name, input.defaultName)
      return brand({ source: 'unresolved-preset', ...fields })
    }
    case 'unresolved-family': {
      const fields = namedFields(input.name, input.defaultName)
      return brand({ source: 'unresolved-family', ...fields })
    }
    case 'authored': {
      const trimmed = input.name.trim()
      if (!trimmed) {
        throw new ResolvedDisplayNameInputError('authored identity requires a non-empty name')
      }
      const fields = namedFields(trimmed, input.defaultName)
      return brand({ source: 'authored', ...fields })
    }
    case 'override': {
      const name = input.name.trim()
      const defaultName = input.defaultName.trim()
      if (!name || !defaultName) {
        throw new ResolvedDisplayNameInputError(
          'override identity requires non-empty name and defaultName',
        )
      }
      return brand({ source: 'override', name, defaultName })
    }
    case 'definition':
    case 'reference':
    case 'family':
    case 'recognized-preset': {
      const trimmed = input.name.trim()
      if (!trimmed) {
        throw new ResolvedDisplayNameInputError(
          `${input.source} identity requires a non-empty name`,
        )
      }
      const fields = namedFields(trimmed, input.defaultName)
      return brand({ source: input.source, ...fields })
    }
    default: {
      const _exhaustive: never = input
      return _exhaustive
    }
  }
}

/** Primary stored label when the arm carries one; empty for incomplete and reference-wait states. */
export function resolvedDisplayNameName(identity: ResolvedDisplayName): string {
  switch (identity.source) {
    case 'incomplete':
    case 'pending-reference':
    case 'unresolved-reference':
      return ''
    default:
      return identity.name
  }
}

/** Default or registry label when the arm carries one. */
export function resolvedDisplayNameDefaultName(identity: ResolvedDisplayName): string {
  switch (identity.source) {
    case 'incomplete':
    case 'pending-reference':
    case 'unresolved-reference':
      return ''
    default:
      return identity.defaultName
  }
}

/** Sole constructor for {@link ResolvedDisplayName}. */
export function resolvedDisplayName(input: ResolvedDisplayNameInput): ResolvedDisplayName
export function resolvedDisplayName(
  name: string,
  source: 'authored' | 'definition' | 'reference' | 'family' | 'recognized-preset',
): ResolvedDisplayName
export function resolvedDisplayName(
  nameOrInput: string | ResolvedDisplayNameInput,
  source?: 'authored' | 'definition' | 'reference' | 'family' | 'recognized-preset',
): ResolvedDisplayName {
  if (typeof nameOrInput === 'object') {
    return buildResolvedDisplayName(nameOrInput)
  }
  return buildResolvedDisplayName({ name: nameOrInput, source: source! })
}
