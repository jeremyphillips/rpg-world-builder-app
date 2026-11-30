import type { ResolvedDisplayName } from '@rpg/contracts'

export const CONTENT_ROW_IDENTITY_KEYS = [
  'monster-traits',
  'monster-actions',
  'species-traits',
  'species-heritage-options',
  'class-features',
  'monster-defined-forms',
] as const

export type ContentRowIdentityKey = (typeof CONTENT_ROW_IDENTITY_KEYS)[number]

export type ContentRowEditField = 'name' | 'nameOverride'

export type ContentRowIdentityBinding = {
  identity: ResolvedDisplayName
  /** Preset or definition label when identity is an override. */
  derivedIdentity?: ResolvedDisplayName
  editField: ContentRowEditField | null
  resetLabel?: string
  detachLabel?: string
  allowInitialEditOnAdd?: boolean
}
