import { beforeAll, describe, expect, it } from 'vitest'

import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { minimalNpcRequestInput } from '../../../test/fixtures/npcs'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { createCampaignNpc } from '../../campaign'
import { classWriteConfig } from '../classes/classes.config'
import { HomebrewClassModel } from '../classes/homebrew-class.model'
import { featWriteConfig } from '../feats/feats.config'
import { HomebrewFeatModel } from '../feats/homebrew-feat.model'
import {
  createHomebrewContent,
  resolveContentEntityForWrite,
  updateContentEntity,
} from './content-write.service'
import { demoteContentToDraft, getContentDemotionAvailability } from './content-status.service'
import {
  contentUsageSurfaceKeyForWriteConfig,
  resolveAuthoritativeContentUsageBlockers,
} from './content-usage/content-usage-resolvers'
import { ContentDuplicationIdempotencyModel } from './duplication/content-duplication-idempotency.model'
import { duplicateContentEntity } from './duplication/duplicate-content.service'
import type { WriteEntityBase } from './content-write-config'

useIntegrationDb()

const minimalClassInput = {
  slug: 'ism-proof-class',
  name: 'ISM Proof Class',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: [], items: [] },
    weapons: { categories: ['simple'], items: [] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 1, from: ['athletics'] }],
      },
    },
    abilityScoreOrder: ['str', 'dex', 'con', 'int', 'wis', 'cha'],
  },
  features: [{ name: 'Test Feature', level: 1 }],
}

const minimalFeatInput = {
  slug: 'ism-proof-feat',
  name: 'ISM Proof Feat',
  category: 'general' as const,
  repeatable: { allowed: false },
}

beforeAll(async () => {
  await ContentDuplicationIdempotencyModel.init()
})

describe('content implicit state machine proofs (R5–R7)', () => {
  describe('R5 — homebrew demote TOCTOU vs new references', () => {
    it('can persist draft status while a campaign NPC still references the class (demote wins race after empty blocker check)', async () => {
      let raceSucceeded = false

      for (let attempt = 0; attempt < 40 && !raceSucceeded; attempt += 1) {
        const campaign = await makeTestCampaign()
        const created = await createHomebrewContent(classWriteConfig, campaign.id, {
          ...minimalClassInput,
          slug: `ism-r5-class-${attempt}-${Date.now()}`,
        })
        expect(created.status).toBe('published')

        const availabilityBefore = await getContentDemotionAvailability(
          classWriteConfig,
          campaign.id,
          created.id,
        )
        expect(availabilityBefore).toEqual({ status: 'allowed' })

        const [demote, npc] = await Promise.all([
          demoteContentToDraft(classWriteConfig, campaign.id, created.id),
          createCampaignNpc(campaign.id, campaign.owner.id, {
            ...minimalNpcRequestInput,
            name: `R5 Race NPC ${attempt}`,
            classes: [{ classId: created.id, level: 1 }],
          }),
        ])

        if (demote.status !== 'demoted') continue

        const persisted = await HomebrewClassModel.findById(created.id).lean()
        const { entity } = await resolveContentEntityForWrite(
          classWriteConfig,
          campaign.id,
          created.id,
        )
        const blockers = await resolveAuthoritativeContentUsageBlockers(
          campaign.id,
          contentUsageSurfaceKeyForWriteConfig(classWriteConfig),
          entity,
        )

        if (persisted?.status === 'draft' && blockers.length > 0) {
          expect(npc.character.classes[0]?.classId).toBe(created.id)
          raceSucceeded = true
        }
      }

      expect(raceSucceeded).toBe(true)
    })
  })

  describe('R6 — homebrew PATCH lost update under stable status', () => {
    it('applies concurrent PATCH bodies with last-write-wins; both writers succeed without stale_revision', async () => {
      const campaign = await makeTestCampaign()
      const created = await createHomebrewContent(featWriteConfig, campaign.id, {
        ...minimalFeatInput,
        slug: `ism-r6-feat-${Date.now()}`,
      })
      expect(created.status).toBe('published')

      const [writerA, writerB] = await Promise.all([
        updateContentEntity(featWriteConfig, campaign.id, created.id, {
          name: 'Concurrent Writer A',
        }),
        updateContentEntity(featWriteConfig, campaign.id, created.id, {
          name: 'Concurrent Writer B',
        }),
      ])

      expect(writerA.status).toBe('published')
      expect(writerB.status).toBe('published')
      expect(writerA.name).toMatch(/Concurrent Writer [AB]/)
      expect(writerB.name).toMatch(/Concurrent Writer [AB]/)

      const finalDoc = await HomebrewFeatModel.findById(created.id).lean()
      expect(finalDoc?.status).toBe('published')
      expect([writerA.name, writerB.name]).toContain(finalDoc?.name)
    })
  })

  describe('R7 — duplicate content concurrent same idempotency key', () => {
    it('can create two draft copies when duplicate requests race before idempotency is recorded', async () => {
      let observedDoubleCreate = false

      for (let attempt = 0; attempt < 40 && !observedDoubleCreate; attempt += 1) {
        const campaign = await makeTestCampaign()
        const source = await createHomebrewContent(featWriteConfig, campaign.id, {
          ...minimalFeatInput,
          slug: `ism-r7-source-${attempt}-${Date.now()}`,
        })
        const idempotencyKey = `ism-r7-dup-key-${attempt}-${Date.now()}`

        const [first, second] = await Promise.all([
          duplicateContentEntity({
            campaignId: campaign.id,
            contentType: 'feats',
            entityId: source.id,
            requestedName: 'R7 Concurrent Dup',
            idempotencyKey,
          }),
          duplicateContentEntity({
            campaignId: campaign.id,
            contentType: 'feats',
            entityId: source.id,
            requestedName: 'R7 Concurrent Dup',
            idempotencyKey,
          }),
        ])

        const firstEntity = first.entity as WriteEntityBase
        const secondEntity = second.entity as WriteEntityBase
        expect(firstEntity.status).toBe('draft')
        expect(secondEntity.status).toBe('draft')

        const copies = await HomebrewFeatModel.find({
          campaignId: campaign.id,
          name: 'R7 Concurrent Dup',
        }).lean()

        if (firstEntity.id !== secondEntity.id && copies.length === 2) {
          observedDoubleCreate = true
          expect(
            await ContentDuplicationIdempotencyModel.countDocuments({
              campaignId: campaign.id,
              idempotencyKey,
            }),
          ).toBe(1)
        }
      }

      expect(observedDoubleCreate).toBe(true)
    })
  })
})
