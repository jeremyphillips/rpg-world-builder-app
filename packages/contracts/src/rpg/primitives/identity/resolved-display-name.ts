import type { IdentityResolution } from './identity-resolution'
import { identityResolved } from './identity-resolution'

export const DISPLAY_NAME_SOURCES = [
  'authored',
  'override',
  'recognized-preset',
  'family',
  'definition',
  'reference',
  'incomplete',
  'unresolved-reference',
  'unresolved-preset',
  'unresolved-definition',
] as const

export type DisplayNameSource = (typeof DISPLAY_NAME_SOURCES)[number]

export type ResolvedDisplayName = {
  readonly name: string
  readonly defaultName: string
  readonly source: DisplayNameSource
  readonly identityStatus: IdentityResolution
}

const RESOLVED_DISPLAY_NAME_BRAND: unique symbol = Symbol('ResolvedDisplayName')

type BrandedResolvedDisplayName = ResolvedDisplayName & {
  readonly [RESOLVED_DISPLAY_NAME_BRAND]: true
}

export type ResolvedDisplayNameInput = {
  name: string
  defaultName?: string
  source: DisplayNameSource
  identityStatus?: IdentityResolution
}

function defaultIdentityForSource(source: DisplayNameSource): IdentityResolution {
  switch (source) {
    case 'authored':
      return identityResolved('authored')
    case 'override':
      return identityResolved('definition')
    case 'recognized-preset':
      return identityResolved('recognized-preset')
    case 'family':
      return identityResolved('family')
    case 'definition':
      return identityResolved('definition')
    case 'reference':
      return identityResolved('reference')
    case 'unresolved-reference':
      return { status: 'unresolved-reference' }
    case 'unresolved-preset':
      return { status: 'unresolved-preset' }
    case 'unresolved-definition':
      return { status: 'unresolved-definition' }
    case 'incomplete':
    default:
      return { status: 'incomplete' }
  }
}

function buildResolvedDisplayName(input: ResolvedDisplayNameInput): BrandedResolvedDisplayName {
  const defaultName = input.defaultName ?? input.name
  const identityStatus = input.identityStatus ?? defaultIdentityForSource(input.source)
  return {
    name: input.name,
    defaultName,
    source: input.source,
    identityStatus,
    [RESOLVED_DISPLAY_NAME_BRAND]: true,
  }
}

/** Sole constructor for {@link ResolvedDisplayName}. */
export function resolvedDisplayName(input: ResolvedDisplayNameInput): BrandedResolvedDisplayName
export function resolvedDisplayName(
  name: string,
  source: DisplayNameSource,
): BrandedResolvedDisplayName
export function resolvedDisplayName(
  nameOrInput: string | ResolvedDisplayNameInput,
  source?: DisplayNameSource,
): BrandedResolvedDisplayName {
  if (typeof nameOrInput === 'object') {
    return buildResolvedDisplayName(nameOrInput)
  }
  return buildResolvedDisplayName({ name: nameOrInput, source: source! })
}
