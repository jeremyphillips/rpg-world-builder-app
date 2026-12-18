import { randomUUID } from 'node:crypto'

import {
  encodeOverlayVersion,
  encodeOverlayVersionFromPatchDocument,
  overlayVersionPredicate,
  OVERLAY_VERSION_UNREADABLE_REVISION,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { useIntegrationDb } from '../../../test/setup/integration-db'
import { ClassPatchModel } from '../classes/class-patch.model'

useIntegrationDb()

const CAMPAIGN_ID = 'overlay-predicate-campaign'
const TARGET_ID = 'srd-cc-5.2.1:fighter'
const GENERATION = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

async function countMatches(predicate: Record<string, unknown>): Promise<number> {
  return ClassPatchModel.collection.countDocuments(predicate)
}

describe('overlayVersionPredicate Mongo evaluation', () => {
  it('matches readable, unreadable, and revision shapes consistently with classification', async () => {
    const generation = GENERATION
    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })

    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
    const scalarPatch = { version: 1, revision: 2, set: {} }
    await ClassPatchModel.collection.insertOne({
      campaignId: CAMPAIGN_ID,
      targetId: TARGET_ID,
      generation,
      patch: scalarPatch,
    })
    const readableToken = encodeOverlayVersionFromPatchDocument({ generation, patch: scalarPatch })
    expect(await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, readableToken))).toBe(
      1,
    )
    const unreadableGuardToken = encodeOverlayVersion({
      generation,
      revision: OVERLAY_VERSION_UNREADABLE_REVISION,
    })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, unreadableGuardToken)),
    ).toBe(0)

    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
    const arrayPatch = { version: 1, revision: [2, 99], set: {} }
    await ClassPatchModel.collection.insertOne({
      campaignId: CAMPAIGN_ID,
      targetId: TARGET_ID,
      generation,
      patch: arrayPatch,
    })
    const staleReadableToken = encodeOverlayVersion({ generation, revision: 2 })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, staleReadableToken)),
    ).toBe(0)
    const arrayUnreadableToken = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: arrayPatch,
    })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, arrayUnreadableToken)),
    ).toBe(1)

    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
    const fractionalPatch = { version: 1, revision: 1.5, set: {} }
    await ClassPatchModel.collection.insertOne({
      campaignId: CAMPAIGN_ID,
      targetId: TARGET_ID,
      generation,
      patch: fractionalPatch,
    })
    const unreadableToken = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: fractionalPatch,
    })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, unreadableToken)),
    ).toBe(1)
    const readableAttempt = encodeOverlayVersion({ generation, revision: 1 })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, readableAttempt)),
    ).toBe(0)

    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
    const stringRevisionPatch = { version: 1, revision: '1', set: {} }
    await ClassPatchModel.collection.insertOne({
      campaignId: CAMPAIGN_ID,
      targetId: TARGET_ID,
      generation,
      patch: stringRevisionPatch,
    })
    const stringRevisionToken = encodeOverlayVersionFromPatchDocument({
      generation,
      patch: stringRevisionPatch,
    })
    expect(
      await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, stringRevisionToken)),
    ).toBe(1)

    for (const revision of [Number.NaN, Number.POSITIVE_INFINITY] as const) {
      await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
      const nonFinitePatch = { version: 1, revision, set: {} }
      await ClassPatchModel.collection.insertOne({
        campaignId: CAMPAIGN_ID,
        targetId: TARGET_ID,
        generation,
        patch: nonFinitePatch,
      })
      const nonFiniteToken = encodeOverlayVersionFromPatchDocument({
        generation,
        patch: nonFinitePatch,
      })
      expect(
        await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, nonFiniteToken)),
      ).toBe(1)
      const readableAttempt = encodeOverlayVersion({ generation, revision: 0 })
      expect(
        await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, readableAttempt)),
      ).toBe(0)
    }
  })

  it('never matches insert-only null token against an existing document', async () => {
    await ClassPatchModel.deleteMany({ campaignId: CAMPAIGN_ID, targetId: TARGET_ID })
    await ClassPatchModel.collection.insertOne({
      campaignId: CAMPAIGN_ID,
      targetId: TARGET_ID,
      generation: randomUUID(),
      patch: { version: 1, revision: 0, set: {} },
    })
    expect(await countMatches(overlayVersionPredicate(CAMPAIGN_ID, TARGET_ID, null))).toBe(0)
  })
})
