import { z } from 'zod'

import { readIdentityId } from '../order'
import { overlayPolicyForParticipant } from '../participant-policies'
import type { SystemOverlayParticipantId } from '../participants'
import type { OverlayPolicyNode } from '../policy'
import type { OverlayChangeEntry, OverlayFieldChange } from './types'

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

export const overlayRowIdentitySideSchema = z.object({
  seed: z.record(z.string(), z.unknown()).optional(),
  campaign: z.record(z.string(), z.unknown()).optional(),
})

export type OverlayRowIdentitySide = z.infer<typeof overlayRowIdentitySideSchema>

export const overlayCollectionIdentityContextSchema = z.object({
  idKey: z.enum(['id', 'entryId']),
  rows: z.record(z.string(), overlayRowIdentitySideSchema),
})

export type OverlayCollectionIdentityContext = z.infer<
  typeof overlayCollectionIdentityContextSchema
>

export const overlayChangeSetIdentityContextSchema = z.object({
  seedEntityName: z.string().optional(),
  campaignEntityName: z.string().optional(),
  seedEquipment: z.array(z.record(z.string(), z.unknown())).optional(),
  campaignEquipment: z.array(z.record(z.string(), z.unknown())).optional(),
  collections: z.record(z.string(), overlayCollectionIdentityContextSchema),
})

export type OverlayChangeSetIdentityContext = z.infer<typeof overlayChangeSetIdentityContextSchema>

type RowRef = {
  collectionPath: string
  rowId: string
  idKey: 'id' | 'entryId'
}

function identityPolicyAtPath(
  participantId: SystemOverlayParticipantId,
  collectionPath: string,
): Extract<OverlayPolicyNode, { kind: 'identity' }> | undefined {
  const root = overlayPolicyForParticipant(participantId, 'publish')
  if (root.kind !== 'deep') return undefined
  const segments = collectionPath.split('.').filter(Boolean)
  let node: OverlayPolicyNode = root
  for (const segment of segments) {
    if (node.kind !== 'deep') return undefined
    const child: OverlayPolicyNode | undefined = node.fields[segment]
    if (!child) return undefined
    node = child
  }
  return node.kind === 'identity' ? node : undefined
}

function readArrayAtFormPath(
  body: Record<string, unknown>,
  formPath: string,
): unknown[] | undefined {
  const segments = formPath.split('.').filter(Boolean)
  let current: unknown = body
  for (const segment of segments) {
    const record = asRecord(current)
    current = record[segment]
  }
  return Array.isArray(current) ? current : undefined
}

function findRowInArray(
  rows: readonly unknown[],
  rowId: string,
  idKey: 'id' | 'entryId',
): Record<string, unknown> | undefined {
  for (const row of rows) {
    const id = readIdentityId(row, idKey)
    if (id === rowId) return asRecord(row)
  }
  return undefined
}

function addRowRef(refs: Map<string, RowRef>, ref: RowRef): void {
  const key = `${ref.collectionPath}#${ref.rowId}`
  if (!refs.has(key)) refs.set(key, ref)
}

function collectRowRefsFromFieldChanges(
  refs: Map<string, RowRef>,
  collectionPath: string,
  fieldChanges: readonly OverlayFieldChange[] | undefined,
  idKey: 'id' | 'entryId',
): void {
  if (!fieldChanges) return
  for (const change of fieldChanges) {
    if (change.rowId) {
      const nestedPath = change.path
        ? `${collectionPath}.${change.path}`.replace(/\.$/, '')
        : collectionPath
      addRowRef(refs, { collectionPath: nestedPath, rowId: change.rowId, idKey })
    }
    if (change.fieldChanges?.length) {
      collectRowRefsFromFieldChanges(refs, collectionPath, change.fieldChanges, idKey)
    }
  }
}

function collectRowRefsFromEntries(
  entries: readonly OverlayChangeEntry[],
  participantId: SystemOverlayParticipantId,
): RowRef[] {
  const refs = new Map<string, RowRef>()
  for (const entry of entries) {
    if (entry.unit === 'row') {
      addRowRef(refs, {
        collectionPath: entry.path,
        rowId: entry.rowId,
        idKey: entry.idKey,
      })
      collectRowRefsFromFieldChanges(refs, entry.path, entry.fieldChanges, entry.idKey)
      continue
    }
    if (entry.unit === 'order') {
      const policy = identityPolicyAtPath(participantId, entry.path)
      const idKey = policy?.idKey ?? 'id'
      for (const rowId of new Set([...entry.seedOrder, ...entry.campaignOrder])) {
        addRowRef(refs, { collectionPath: entry.path, rowId, idKey })
      }
    }
  }
  return [...refs.values()]
}

function readEntityName(body: Record<string, unknown>): string | undefined {
  const name = body.name
  return typeof name === 'string' && name.trim().length > 0 ? name.trim() : undefined
}

export function buildOverlayChangeSetIdentityContext(input: {
  participantId: SystemOverlayParticipantId
  seed: Record<string, unknown>
  effective: Record<string, unknown>
  entries: readonly OverlayChangeEntry[]
}): OverlayChangeSetIdentityContext {
  const refs = collectRowRefsFromEntries(input.entries, input.participantId)
  const collections: OverlayChangeSetIdentityContext['collections'] = {}

  for (const ref of refs) {
    const policy = identityPolicyAtPath(input.participantId, ref.collectionPath)
    const idKey = policy?.idKey ?? ref.idKey
    const bucket = collections[ref.collectionPath] ?? { idKey, rows: {} }
    bucket.idKey = idKey

    const seedRows = readArrayAtFormPath(input.seed, ref.collectionPath) ?? []
    const campaignRows = readArrayAtFormPath(input.effective, ref.collectionPath) ?? []
    const seedRow = findRowInArray(seedRows, ref.rowId, idKey)
    const campaignRow = findRowInArray(campaignRows, ref.rowId, idKey)

    const existing = bucket.rows[ref.rowId] ?? {}
    bucket.rows[ref.rowId] = {
      ...(existing.seed ? { seed: existing.seed } : {}),
      ...(existing.campaign ? { campaign: existing.campaign } : {}),
      ...(seedRow ? { seed: seedRow } : {}),
      ...(campaignRow ? { campaign: campaignRow } : {}),
    }
    collections[ref.collectionPath] = bucket
  }

  const readEquipment = (body: Record<string, unknown>): Record<string, unknown>[] | undefined => {
    const equipment = body.equipment
    if (!Array.isArray(equipment)) return undefined
    return equipment.map((entry) => asRecord(entry))
  }

  return {
    seedEntityName: readEntityName(input.seed),
    campaignEntityName: readEntityName(input.effective),
    seedEquipment: readEquipment(input.seed),
    campaignEquipment: readEquipment(input.effective),
    collections,
  }
}

/** Resolves identity collection policy at a dotted form path (exports for tests). */
export function overlayIdentityCollectionPolicy(
  participantId: SystemOverlayParticipantId,
  collectionPath: string,
): Extract<OverlayPolicyNode, { kind: 'identity' }> | undefined {
  return identityPolicyAtPath(participantId, collectionPath)
}
