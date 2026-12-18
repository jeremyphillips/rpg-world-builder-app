import { describe, expect, it } from 'vitest'

import {
  decodeOverlayVersion,
  encodeOverlayVersion,
  encodeOverlayVersionFromPatchDocument,
  isReadablePatchRevision,
  overlayVersionPredicate,
  overlayVersionsEqual,
  OVERLAY_VERSION_UNREADABLE_REVISION,
  readPatchRevisionVariant,
} from '../overlay-version'

const GENERATION = '11111111-2222-4333-8444-555555555555'

describe('overlay version token', () => {
  it('round-trips readable and unreadable revisions', () => {
    const readable = encodeOverlayVersion({ generation: GENERATION, revision: 4 })
    expect(decodeOverlayVersion(readable)).toEqual({ generation: GENERATION, revision: 4 })

    const unreadable = encodeOverlayVersion({
      generation: GENERATION,
      revision: OVERLAY_VERSION_UNREADABLE_REVISION,
    })
    expect(decodeOverlayVersion(unreadable)).toEqual({
      generation: GENERATION,
      revision: OVERLAY_VERSION_UNREADABLE_REVISION,
    })
  })

  it('derives tokens from stored patch documents', () => {
    expect(
      encodeOverlayVersionFromPatchDocument({
        generation: GENERATION,
        patch: { version: 1, revision: 2, set: {} },
      }),
    ).toEqual(encodeOverlayVersion({ generation: GENERATION, revision: 2 }))

    expect(
      encodeOverlayVersionFromPatchDocument({
        generation: GENERATION,
        patch: { version: 1, revision: -1, set: {} },
      }),
    ).toEqual(
      encodeOverlayVersion({
        generation: GENERATION,
        revision: OVERLAY_VERSION_UNREADABLE_REVISION,
      }),
    )
  })

  it('builds mongo predicates for null, readable, and unreadable tokens', () => {
    expect(overlayVersionPredicate('camp', 'target', null)).toEqual({
      campaignId: 'camp',
      targetId: 'target',
      generation: { $in: [] },
    })

    const readableToken = encodeOverlayVersion({ generation: GENERATION, revision: 3 })
    expect(overlayVersionPredicate('camp', 'target', readableToken)).toEqual({
      campaignId: 'camp',
      targetId: 'target',
      generation: GENERATION,
      $expr: {
        $and: [{ $eq: ['$patch.revision', 3] }, { $not: { $isArray: '$patch.revision' } }],
      },
    })

    const unreadableToken = encodeOverlayVersion({
      generation: GENERATION,
      revision: OVERLAY_VERSION_UNREADABLE_REVISION,
    })
    expect(overlayVersionPredicate('camp', 'target', unreadableToken)).toMatchObject({
      campaignId: 'camp',
      targetId: 'target',
      generation: GENERATION,
    })
    expect(
      (overlayVersionPredicate('camp', 'target', unreadableToken) as { $expr?: unknown }).$expr,
    ).toBeDefined()
  })

  it.each([
    { label: 'non-negative integer', revision: 2, readable: true },
    { label: 'fractional number', revision: 1.5, readable: false },
    { label: 'negative number', revision: -1, readable: false },
    { label: 'missing revision', revision: undefined, readable: false },
    { label: 'non-numeric revision', revision: '1', readable: false },
    { label: 'NaN revision', revision: Number.NaN, readable: false },
    { label: 'Infinity revision', revision: Number.POSITIVE_INFINITY, readable: false },
  ])(
    'classifies $label consistently for decode and overlayVersionPredicate',
    ({ revision, readable }) => {
      const patch =
        revision === undefined ? { version: 1, set: {} } : { version: 1, revision, set: {} }

      expect(isReadablePatchRevision(revision)).toBe(readable)
      expect(readPatchRevisionVariant(patch)).toBe(
        readable ? revision : OVERLAY_VERSION_UNREADABLE_REVISION,
      )

      const token = encodeOverlayVersionFromPatchDocument({
        generation: GENERATION,
        patch,
      })
      const decoded = decodeOverlayVersion(token)
      expect(decoded?.revision).toBe(readable ? revision : OVERLAY_VERSION_UNREADABLE_REVISION)

      const predicate = overlayVersionPredicate('camp', 'target', token)
      expect(predicate).toMatchObject({
        campaignId: 'camp',
        targetId: 'target',
        generation: GENERATION,
      })
      if (readable) {
        expect((predicate as { $expr?: { $and?: unknown[] } }).$expr?.$and).toEqual([
          { $eq: ['$patch.revision', revision] },
          { $not: { $isArray: '$patch.revision' } },
        ])
      } else {
        expect((predicate as { $expr?: unknown }).$expr).toBeDefined()
      }
    },
  )

  it('treats unsafe integer revisions as unreadable on the wire', () => {
    const unsafeRevision = Number.MAX_SAFE_INTEGER + 1
    expect(isReadablePatchRevision(unsafeRevision)).toBe(false)
    const patch = { version: 1, revision: unsafeRevision, set: {} }
    expect(readPatchRevisionVariant(patch)).toBe(OVERLAY_VERSION_UNREADABLE_REVISION)
    const token = encodeOverlayVersionFromPatchDocument({ generation: GENERATION, patch })
    expect(decodeOverlayVersion(token)?.revision).toBe(OVERLAY_VERSION_UNREADABLE_REVISION)
  })

  it('compares overlay versions with null-insert semantics', () => {
    expect(overlayVersionsEqual(null, null)).toBe(true)
    const token = encodeOverlayVersion({ generation: GENERATION, revision: 0 })
    expect(overlayVersionsEqual(token, token)).toBe(true)
    expect(overlayVersionsEqual(token, null)).toBe(false)
    expect(overlayVersionsEqual('not-a-token', token)).toBe(false)
  })
})
