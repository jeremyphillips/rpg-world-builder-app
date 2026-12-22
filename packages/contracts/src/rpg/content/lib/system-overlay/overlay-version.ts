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

function utf8ToBytes(value: string): Uint8Array {
  const bytes: number[] = []
  for (let index = 0; index < value.length; index += 1) {
    let codePoint = value.charCodeAt(index)
    if (codePoint >= 0xd800 && codePoint <= 0xdbff && index + 1 < value.length) {
      const next = value.charCodeAt(index + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        codePoint = 0x10000 + ((codePoint - 0xd800) << 10) + (next - 0xdc00)
        index += 1
      }
    }
    if (codePoint < 0x80) bytes.push(codePoint)
    else if (codePoint < 0x800) bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f))
    else if (codePoint < 0x10000) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      )
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      )
    }
  }
  return Uint8Array.from(bytes)
}

function bytesToUtf8(bytes: Uint8Array): string {
  let output = ''
  for (let index = 0; index < bytes.length; ) {
    const byte = bytes[index]!
    if (byte < 0x80) {
      output += String.fromCharCode(byte)
      index += 1
      continue
    }
    if ((byte & 0xe0) === 0xc0 && index + 1 < bytes.length) {
      const codePoint = ((byte & 0x1f) << 6) | (bytes[index + 1]! & 0x3f)
      output += String.fromCharCode(codePoint)
      index += 2
      continue
    }
    if ((byte & 0xf0) === 0xe0 && index + 2 < bytes.length) {
      const codePoint =
        ((byte & 0x0f) << 12) | ((bytes[index + 1]! & 0x3f) << 6) | (bytes[index + 2]! & 0x3f)
      output += String.fromCharCode(codePoint)
      index += 3
      continue
    }
    if ((byte & 0xf8) === 0xf0 && index + 3 < bytes.length) {
      const codePoint =
        ((byte & 0x07) << 18) |
        ((bytes[index + 1]! & 0x3f) << 12) |
        ((bytes[index + 2]! & 0x3f) << 6) |
        (bytes[index + 3]! & 0x3f)
      const adjusted = codePoint - 0x10000
      output += String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff))
      index += 4
      continue
    }
    output += '\uFFFD'
    index += 1
  }
  return output
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function bytesToBase64Url(bytes: Uint8Array): string {
  let base64 = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const chunk = (bytes[index]! << 16) | ((bytes[index + 1] ?? 0) << 8) | (bytes[index + 2] ?? 0)
    base64 += BASE64_ALPHABET[(chunk >> 18) & 0x3f]
    base64 += BASE64_ALPHABET[(chunk >> 12) & 0x3f]
    base64 += index + 1 < bytes.length ? BASE64_ALPHABET[(chunk >> 6) & 0x3f] : '='
    base64 += index + 2 < bytes.length ? BASE64_ALPHABET[chunk & 0x3f] : '='
  }
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(token: string): Uint8Array {
  const padded =
    token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4)
  const bytes: number[] = []
  for (let index = 0; index < padded.length; index += 4) {
    const chunk =
      (BASE64_ALPHABET.indexOf(padded[index]!) << 18) |
      (BASE64_ALPHABET.indexOf(padded[index + 1]!) << 12) |
      (BASE64_ALPHABET.indexOf(padded[index + 2]!) << 6) |
      BASE64_ALPHABET.indexOf(padded[index + 3]!)
    bytes.push((chunk >> 16) & 0xff)
    if (padded[index + 2] !== '=') bytes.push((chunk >> 8) & 0xff)
    if (padded[index + 3] !== '=') bytes.push(chunk & 0xff)
  }
  return Uint8Array.from(bytes)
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
