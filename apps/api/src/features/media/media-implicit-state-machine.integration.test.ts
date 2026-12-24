import { randomUUID } from 'node:crypto'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { createMediaAssetRecord, incrementMediaAssetReferenceCount } from './media.repository'
import { MediaAssetModel } from './media-asset.model'
import { reclaimExpiredAssets } from './lib/reclaim-expired-assets'
import { useIntegrationDb } from '../../test/setup/integration-db'

vi.mock('./lib/storage.lib', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...(actual as Record<string, unknown>),
    deleteMediaAssetDir: vi.fn().mockRejectedValue(new Error('injected delete failure')),
  }
})

useIntegrationDb()

async function seedAsset(input: {
  lifecycle?: 'ready' | 'expired' | 'deleting'
  referenceCount?: number
  leaseExpiresAt?: Date
}) {
  const assetId = randomUUID()
  await createMediaAssetRecord({
    _id: assetId,
    sessionId: randomUUID(),
    scopeKind: 'campaign-content',
    scopeKey: 'campaign-content:camp-r8',
    campaignId: 'camp-r8',
    createdByUserId: 'user-r8',
    storageKey: `media/${assetId}/original.png`,
    originalFilename: 'sample.png',
    mimeType: 'image/png',
    byteSize: 128,
    orientedWidth: 1200,
    orientedHeight: 900,
    contentHash: randomUUID(),
    animated: false,
    lifecycle: input.lifecycle ?? 'ready',
    referenceCount: input.referenceCount ?? 0,
    leaseExpiresAt: input.leaseExpiresAt ?? new Date(Date.now() + 60_000),
  })
  return assetId
}

describe('media implicit state machine proofs (R8)', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('latent reclaim and stuck deleting', () => {
    it('leaves lifecycle at deleting when file removal fails during reclaim', async () => {
      const assetId = await seedAsset({
        lifecycle: 'expired',
        referenceCount: 0,
        leaseExpiresAt: new Date(Date.now() - 60_000),
      })

      const result = await reclaimExpiredAssets(new Date())
      expect(result.reclaimedAssetIds).not.toContain(assetId)

      const doc = await MediaAssetModel.findById(assetId).lean()
      expect(doc?.lifecycle).toBe('deleting')
    })
  })

  describe('refCount without lifecycle guard', () => {
    it('increments referenceCount on a deleting asset without checking lifecycle', async () => {
      const assetId = await seedAsset({ lifecycle: 'deleting', referenceCount: 1 })

      await incrementMediaAssetReferenceCount(assetId, 2)

      const doc = await MediaAssetModel.findById(assetId).lean()
      expect(doc?.lifecycle).toBe('deleting')
      expect(doc?.referenceCount).toBe(3)
    })
  })
})
