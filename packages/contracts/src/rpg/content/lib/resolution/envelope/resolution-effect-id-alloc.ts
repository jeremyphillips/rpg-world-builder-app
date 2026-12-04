import { resolutionEffectIdSchema, type ResolutionEffectId } from './resolution-effect-id'

type GlobalWithWebCrypto = typeof globalThis & {
  crypto?: {
    randomUUID?: () => string
  }
}

function createDefaultResolutionEffectUuid(): string {
  const cryptoApi = (globalThis as GlobalWithWebCrypto).crypto
  if (typeof cryptoApi?.randomUUID !== 'function') {
    throw new Error('crypto.randomUUID is required to allocate resolution effect ids.')
  }
  return cryptoApi.randomUUID()
}

/**
 * Single authoritative path for **dynamically authored** resolution effect ids.
 *
 * Always mints an opaque UUID (collision loop against `existingIds` only). Static
 * catalog seeds and preset templates must declare semantic ids and must not call
 * this function. Do not branch on library contents (for example “first damage uses
 * primary”). Tests should mock `crypto.randomUUID` for deterministic ids.
 */
export function nextResolutionEffectId(existingIds: readonly string[] = []): ResolutionEffectId {
  const taken = new Set(existingIds)
  let id = createDefaultResolutionEffectUuid()
  while (taken.has(id)) id = createDefaultResolutionEffectUuid()
  return resolutionEffectIdSchema.parse(id)
}
