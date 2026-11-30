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
] as const

export type DisplayNameSource = (typeof DISPLAY_NAME_SOURCES)[number]

export type ResolvedDisplayName = {
  readonly name: string
  readonly source: DisplayNameSource
}

export function resolvedDisplayName(name: string, source: DisplayNameSource): ResolvedDisplayName {
  return { name, source }
}
