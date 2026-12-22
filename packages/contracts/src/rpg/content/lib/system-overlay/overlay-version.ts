import { z } from 'zod'

export const OVERLAY_VERSION_UNREADABLE_REVISION = 'unreadable' as const

export type OverlayVersionUnreadableRevision = typeof OVERLAY_VERSION_UNREADABLE_REVISION

export type DecodedOverlayVersion = {
  generation: string
  revision: number | OverlayVersionUnreadableRevision
}

const overlayVersionWireSchema = z.union([
  z.object({ v: z.literal(1), g: z.string().min(1), r: z.number().int().min(0) }),
  z.object({ v: z.literal(1), g: z.string().min(1), u: z.literal(true) }),
])

/** DOM globals used at runtime (Node 16+ / browsers); declared here for ES2023-only dependents. */
declare const TextEncoder: {
  new (): { encode(input: string): Uint8Array }
}
declare const TextDecoder: {
  new (): { decode(input: Uint8Array): string }
}
declare function btoa(data: string): string
declare function atob(data: string): string

function utf8ToBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value)
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes)
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const base64 = btoa(binary)
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(token: string): Uint8Array {
  const padded =
    token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

export function isReadablePatchRevision(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    Number.isFinite(value)
  )
}

export function readPatchRevisionVariant(
  patch: unknown,
): number | OverlayVersionUnreadableRevision {
  if (patch === null || patch === undefined || typeof patch !== 'object') {
    return OVERLAY_VERSION_UNREADABLE_REVISION
  }
  const revision = (patch as { revision?: unknown }).revision
  return isReadablePatchRevision(revision) ? revision : OVERLAY_VERSION_UNREADABLE_REVISION
}

export function encodeOverlayVersion(decoded: DecodedOverlayVersion): string {
  const payload =
    decoded.revision === OVERLAY_VERSION_UNREADABLE_REVISION
      ? { v: 1 as const, g: decoded.generation, u: true as const }
      : { v: 1 as const, g: decoded.generation, r: decoded.revision }
  return bytesToBase64Url(utf8ToBytes(JSON.stringify(payload)))
}

export function decodeOverlayVersion(token: string): DecodedOverlayVersion | null {
  try {
    const parsed = overlayVersionWireSchema.safeParse(
      JSON.parse(bytesToUtf8(base64UrlToBytes(token))),
    )
    if (!parsed.success) return null
    const wire = parsed.data
    if ('u' in wire) {
      return { generation: wire.g, revision: OVERLAY_VERSION_UNREADABLE_REVISION }
    }
    return { generation: wire.g, revision: wire.r }
  } catch {
    return null
  }
}

export function encodeOverlayVersionFromPatchDocument(args: {
  generation: string
  patch: unknown
}): string {
  return encodeOverlayVersion({
    generation: args.generation,
    revision: readPatchRevisionVariant(args.patch),
  })
}

export function patchDocumentMissingGeneration(generation: unknown): generation is undefined {
  return typeof generation !== 'string' || generation.length === 0
}

export type OverlayVersionMongoPredicate = Record<string, unknown>

/** Shared optimistic-concurrency filter for overlay updates and reset. */
export function overlayVersionPredicate(
  campaignId: string,
  targetId: string,
  token: string | null,
): OverlayVersionMongoPredicate {
  if (token === null) {
    // Insert-only path uses insertOne + the unique (campaignId, targetId) index — not this filter.
    return { campaignId, targetId, generation: { $in: [] } }
  }
  const decoded = decodeOverlayVersion(token)
  if (!decoded) {
    return { campaignId, targetId, generation: '__invalid__' }
  }
  const base = { campaignId, targetId, generation: decoded.generation }
  if (decoded.revision === OVERLAY_VERSION_UNREADABLE_REVISION) {
    return {
      ...base,
      $expr: {
        $or: [
          { $eq: [{ $type: '$patch.revision' }, 'missing'] },
          { $isArray: '$patch.revision' },
          {
            $not: {
              $and: [
                { $in: [{ $type: '$patch.revision' }, ['int', 'long', 'double']] },
                { $gte: ['$patch.revision', 0] },
                { $eq: [{ $mod: ['$patch.revision', 1] }, 0] },
              ],
            },
          },
        ],
      },
    }
  }
  return {
    ...base,
    $expr: {
      $and: [
        { $eq: ['$patch.revision', decoded.revision] },
        { $not: { $isArray: '$patch.revision' } },
      ],
    },
  }
}

export function overlayVersionsEqual(
  expected: string | null | undefined,
  current: string | null | undefined,
): boolean {
  const normalizedExpected = expected ?? null
  const normalizedCurrent = current ?? null
  if (normalizedExpected === null && normalizedCurrent === null) return true
  if (normalizedExpected === null || normalizedCurrent === null) return false
  const decodedExpected = decodeOverlayVersion(normalizedExpected)
  const decodedCurrent = decodeOverlayVersion(normalizedCurrent)
  if (!decodedExpected || !decodedCurrent) return false
  return (
    decodedExpected.generation === decodedCurrent.generation &&
    decodedExpected.revision === decodedCurrent.revision
  )
}
