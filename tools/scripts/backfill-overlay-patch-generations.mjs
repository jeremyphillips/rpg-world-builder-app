/**
 * Assigns a top-level `generation` UUID to overlay patch documents that lack one.
 * Idempotent: only updates documents where `generation` is missing. Never touches `patch`.
 *
 * Node driver only — run against local dev Mongo:
 *
 *   node tools/scripts/backfill-overlay-patch-generations.mjs
 *   node tools/scripts/backfill-overlay-patch-generations.mjs --dry-run
 *
 * Collections (content overlays only — not campaign ruleset patches):
 *   classpatches, subclasspatches, featpatches, spellpatches, equipmentpatches,
 *   speciespatches, skillproficiencypatches, monsterpatches
 */

import {
  backfillOverlayPatchGenerations,
  OVERLAY_PATCH_COLLECTIONS,
  randomUuidV4,
} from './lib/backfill-overlay-patch-generations-core.mjs'

function parseArgs(argv) {
  return { dryRun: argv.includes('--dry-run') }
}

const { dryRun } = parseArgs(process.argv.slice(2))

async function runWithMongoose(dryRunFlag) {
  const mongoose = (await import('mongoose')).default
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is required to run the backfill with the Node driver.')
  }
  await mongoose.connect(uri)
  try {
    for (const collectionName of OVERLAY_PATCH_COLLECTIONS) {
      const coll = mongoose.connection.collection(collectionName)
      const missing = await coll.countDocuments({ generation: { $exists: false } })
      if (missing === 0) {
        console.log(`[backfill-overlay-patch-generations] ${collectionName}: 0 missing (skip)`)
        continue
      }
      if (dryRunFlag) {
        console.log(
          `[backfill-overlay-patch-generations] ${collectionName}: would set generation on ${missing} document(s)`,
        )
        continue
      }
    }

    const { wouldUpdate, updated } = await backfillOverlayPatchGenerations(mongoose.connection, {
      dryRun: dryRunFlag,
      randomUuid: randomUuidV4,
    })

    if (dryRunFlag) {
      console.log(
        `[backfill-overlay-patch-generations] dry-run complete — ${wouldUpdate} document(s) would be updated`,
      )
    } else {
      console.log(
        `[backfill-overlay-patch-generations] done — updated ${updated} document(s) across overlay collections`,
      )
    }
  } finally {
    await mongoose.disconnect()
  }
}

runWithMongoose(dryRun).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
