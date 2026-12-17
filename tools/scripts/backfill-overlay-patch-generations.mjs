/**
 * Assigns a top-level `generation` UUID to overlay patch documents that lack one.
 * Idempotent: only updates documents where `generation` is missing. Never touches `patch`.
 *
 * Collections (content overlays only — not campaign ruleset patches):
 *   classpatches, subclasspatches, featpatches, spellpatches, equipmentpatches,
 *   speciespatches, skillproficiencypatches, monsterpatches
 *
 * Usage (local dev mongo):
 *
 *   node tools/scripts/backfill-overlay-patch-generations.mjs
 *   node tools/scripts/backfill-overlay-patch-generations.mjs --dry-run
 *
 * With mongosh (no Node driver):
 *
 *   mongosh "$MONGODB_URI" --quiet < tools/scripts/backfill-overlay-patch-generations.mjs
 */

const OVERLAY_PATCH_COLLECTIONS = [
  'classpatches',
  'subclasspatches',
  'featpatches',
  'spellpatches',
  'equipmentpatches',
  'speciespatches',
  'skillproficiencypatches',
  'monsterpatches',
]

function parseArgs(argv) {
  return { dryRun: argv.includes('--dry-run') }
}

function randomUuidV4() {
  return crypto.randomUUID()
}

async function runWithMongoose(dryRun) {
  const mongoose = (await import('mongoose')).default
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is required to run the backfill with the Node driver.')
  }
  await mongoose.connect(uri)
  try {
    let wouldUpdate = 0
    let updated = 0
    for (const collectionName of OVERLAY_PATCH_COLLECTIONS) {
      const coll = mongoose.connection.collection(collectionName)
      const missing = await coll.countDocuments({ generation: { $exists: false } })
      if (missing === 0) {
        console.log(`[backfill-overlay-patch-generations] ${collectionName}: 0 missing (skip)`)
        continue
      }
      if (dryRun) {
        wouldUpdate += missing
        console.log(
          `[backfill-overlay-patch-generations] ${collectionName}: would set generation on ${missing} document(s)`,
        )
        continue
      }
      const cursor = coll.find({ generation: { $exists: false } }, { projection: { _id: 1 } })
      let collectionUpdated = 0
      for await (const doc of cursor) {
        const result = await coll.updateOne(
          { _id: doc._id, generation: { $exists: false } },
          { $set: { generation: randomUuidV4() } },
        )
        collectionUpdated += result.modifiedCount
      }
      updated += collectionUpdated
      console.log(
        `[backfill-overlay-patch-generations] ${collectionName}: set generation on ${collectionUpdated} document(s)`,
      )
    }
    if (dryRun) {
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

function runWithMongosh(dryRun) {
  let wouldUpdate = 0
  let updated = 0
  print(
    `[backfill-overlay-patch-generations] database: ${db.getName()}${dryRun ? ' (dry-run)' : ''}`,
  )

  for (const collectionName of OVERLAY_PATCH_COLLECTIONS) {
    const coll = db.getCollection(collectionName)
    const missing = coll.countDocuments({ generation: { $exists: false } })
    if (missing === 0) {
      print(`[backfill-overlay-patch-generations] ${collectionName}: 0 missing (skip)`)
      continue
    }
    if (dryRun) {
      wouldUpdate += missing
      print(
        `[backfill-overlay-patch-generations] ${collectionName}: would set generation on ${missing} document(s)`,
      )
      continue
    }
    const cursor = coll.find({ generation: { $exists: false } }, { _id: 1 })
    let collectionUpdated = 0
    while (cursor.hasNext()) {
      const doc = cursor.next()
      const result = coll.updateOne(
        { _id: doc._id, generation: { $exists: false } },
        { $set: { generation: randomUUID() } },
      )
      collectionUpdated += result.modifiedCount
    }
    updated += collectionUpdated
    print(
      `[backfill-overlay-patch-generations] ${collectionName}: set generation on ${collectionUpdated} document(s)`,
    )
  }

  if (dryRun) {
    print(
      `[backfill-overlay-patch-generations] dry-run complete — ${wouldUpdate} document(s) would be updated`,
    )
  } else {
    print(
      `[backfill-overlay-patch-generations] done — updated ${updated} document(s) across overlay collections`,
    )
  }
}

const { dryRun } = parseArgs(process.argv.slice(2))

if (typeof db !== 'undefined') {
  runWithMongosh(dryRun)
} else {
  runWithMongoose(dryRun).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
