import { randomUUID } from 'node:crypto'

import mongoose from 'mongoose'
import { describe, expect, it } from 'vitest'

import {
  backfillOverlayPatchGenerations,
  OVERLAY_PATCH_COLLECTIONS,
} from '../../../../../../tools/scripts/lib/backfill-overlay-patch-generations-core.mjs'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { ClassPatchModel } from '../classes/class-patch.model'
import { EquipmentPatchModel } from '../equipment/equipment-patch.model'
import { FeatPatchModel } from '../feats/feat-patch.model'
import { MonsterPatchModel } from '../monsters/monster-patch.model'
import { SkillProficiencyPatchModel } from '../skill-proficiencies/skill-proficiency-patch.model'
import { SpeciesPatchModel } from '../species/species-patch.model'
import { SpellPatchModel } from '../spells/spell-patch.model'
import { SubclassPatchModel } from '../subclasses/subclass-patch.model'

useIntegrationDb()

const PATCH_MODELS = [
  ClassPatchModel,
  SubclassPatchModel,
  FeatPatchModel,
  SpellPatchModel,
  EquipmentPatchModel,
  SpeciesPatchModel,
  SkillProficiencyPatchModel,
  MonsterPatchModel,
] as const

describe('backfill overlay patch generations', () => {
  it('covers every overlay collection with preserve, assign, idempotence, and dry-run semantics', async () => {
    expect(PATCH_MODELS).toHaveLength(OVERLAY_PATCH_COLLECTIONS.length)

    const campaignId = randomUUID()
    const preservedGeneration = randomUUID()
    const samplePatch = { version: 1, revision: 0, set: { name: 'Backfill sample' } }

    for (const [index, model] of PATCH_MODELS.entries()) {
      const targetId = `backfill-target-${index}`
      await model.collection.insertOne({
        campaignId,
        targetId,
        generation: preservedGeneration,
        patch: samplePatch,
      })
      await model.collection.insertOne({
        campaignId,
        targetId: `${targetId}-missing`,
        patch: { ...samplePatch, set: { name: `Missing generation ${index}` } },
      })
    }

    const uuidSequence = PATCH_MODELS.map(() => randomUUID())
    let uuidIndex = 0

    const first = await backfillOverlayPatchGenerations(mongoose.connection, {
      randomUuid: () => uuidSequence[uuidIndex++] ?? randomUUID(),
    })
    expect(first.updated).toBe(PATCH_MODELS.length)

    for (const [index, model] of PATCH_MODELS.entries()) {
      const preserved = await model
        .findOne({ campaignId, targetId: `backfill-target-${index}` })
        .lean<{ generation?: string; patch?: unknown }>()
      expect(preserved?.generation).toBe(preservedGeneration)
      expect(preserved?.patch).toEqual(samplePatch)

      const missing = await model
        .findOne({ campaignId, targetId: `backfill-target-${index}-missing` })
        .lean<{ generation?: string; patch?: unknown }>()
      expect(missing?.generation).toBe(uuidSequence[index])
      expect(missing?.patch).toEqual({
        ...samplePatch,
        set: { name: `Missing generation ${index}` },
      })
    }

    const second = await backfillOverlayPatchGenerations(mongoose.connection)
    expect(second.updated).toBe(0)

    uuidIndex = 0
    const dryCollection = mongoose.connection.collection('monsterpatches')
    await dryCollection.insertOne({
      campaignId: randomUUID(),
      targetId: 'dry-run-target',
      patch: samplePatch,
    })
    const missingBeforeDry = await dryCollection.countDocuments({ generation: { $exists: false } })

    const dry = await backfillOverlayPatchGenerations(mongoose.connection, {
      dryRun: true,
      randomUuid: () => {
        throw new Error('dry-run must not assign generations')
      },
    })
    expect(dry.wouldUpdate).toBeGreaterThanOrEqual(missingBeforeDry)
    expect(await dryCollection.countDocuments({ generation: { $exists: false } })).toBe(
      missingBeforeDry,
    )
  })
})
