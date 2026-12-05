import type { RegisteredDefinitionKey } from './mechanical-definition-registry'

const FAMILY_ID_PREFIX = 'family:'

export type FamilyReference = RegisteredDefinitionKey & { familyId: string }
export type FamilyLeaf = 'generic' | { presetId: string }
type ParsedFamilyLeaf = FamilyReference & ({ generic: true } | { generic: false; presetId: string })

export function familyAcquisitionItemId(reference: FamilyReference, leaf: FamilyLeaf): string {
  const prefix = `${FAMILY_ID_PREFIX}${reference.namespace}:${reference.definitionId}:${reference.familyId}`
  return leaf === 'generic' ? `${prefix}:generic` : `${prefix}:preset:${leaf.presetId}`
}

export function parseFamilyAcquisitionItemId(id: string): ParsedFamilyLeaf | undefined {
  if (!id.startsWith(FAMILY_ID_PREFIX)) return undefined
  const segments = id.slice(FAMILY_ID_PREFIX.length).split(':')
  const [namespace, definitionId, familyId, kind, presetId] = segments
  if (namespace !== 'monster-action' && namespace !== 'creature-trait') return undefined
  if (!definitionId || !familyId) return undefined
  const reference = { namespace, definitionId, familyId } satisfies FamilyReference
  if (kind === 'generic' && segments.length === 4) return { ...reference, generic: true }
  if (kind === 'preset' && presetId && segments.length === 5) {
    return { ...reference, generic: false, presetId }
  }
  return undefined
}
