import { describe, expect, it } from 'vitest'

import {
  decodeOverlayVersion,
  encodeOverlayVersion,
  encodeOverlayVersionFromPatchDocument,
  overlayVersionPredicate,
  overlayVersionsEqual,
  OVERLAY_VERSION_UNREADABLE_REVISION,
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
      generation: { $exists: false },
    })

    const readableToken = encodeOverlayVersion({ generation: GENERATION, revision: 3 })
    expect(overlayVersionPredicate('camp', 'target', readableToken)).toEqual({
      campaignId: 'camp',
      targetId: 'target',
      generation: GENERATION,
      'patch.revision': 3,
    })

    const unreadableToken = encodeOverlayVersion({
      generation: GENERATION,
      revision: OVERLAY_VERSION_UNREADABLE_REVISION,
    })
    expect(overlayVersionPredicate('camp', 'target', unreadableToken)).toEqual({
      campaignId: 'camp',
      targetId: 'target',
      generation: GENERATION,
      $nor: [{ 'patch.revision': { $type: ['int', 'long', 'double'], $gte: 0 } }],
    })
  })

  it('compares overlay versions with null-insert semantics', () => {
    expect(overlayVersionsEqual(null, null)).toBe(true)
    const token = encodeOverlayVersion({ generation: GENERATION, revision: 0 })
    expect(overlayVersionsEqual(token, token)).toBe(true)
    expect(overlayVersionsEqual(token, null)).toBe(false)
    expect(overlayVersionsEqual('not-a-token', token)).toBe(false)
  })
})
