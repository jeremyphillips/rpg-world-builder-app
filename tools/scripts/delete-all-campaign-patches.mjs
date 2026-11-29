/**
 * Deletes every document in all campaign overlay / ruleset patch collections.
 *
 * Content overlays (versioned StoredOverlay on system catalog records):
 *   classpatches, subclasspatches, featpatches, spellpatches, equipmentpatches,
 *   speciespatches, skillproficiencypatches, monsterpatches
 *
 * Campaign ruleset homebrew (vocabulary + character creation + mechanics):
 *   campaignrulesetpatches
 *
 * Usage (local docker mongo-rs from repo root):
 *
 *   docker exec -i rpg-world-builder-app-mongo-rs-1 mongosh \
 *     "mongodb://127.0.0.1:27017/rpg?replicaSet=rs0" \
 *     --quiet < tools/scripts/delete-all-campaign-patches.mjs
 *
 * With mongosh on PATH (matches apps/api/.env or root .env.local MONGODB_URI):
 *
 *   mongosh "$MONGODB_URI" --quiet < tools/scripts/delete-all-campaign-patches.mjs
 */

const PATCH_COLLECTIONS = [
  'classpatches',
  'subclasspatches',
  'featpatches',
  'spellpatches',
  'equipmentpatches',
  'speciespatches',
  'skillproficiencypatches',
  'monsterpatches',
  'campaignrulesetpatches',
]

let grandTotalBefore = 0
let grandTotalDeleted = 0

print(`[delete-all-campaign-patches] database: ${db.getName()}`)

for (const collectionName of PATCH_COLLECTIONS) {
  const coll = db.getCollection(collectionName)
  const before = coll.countDocuments({})
  grandTotalBefore += before
  if (before === 0) {
    print(`[delete-all-campaign-patches] ${collectionName}: 0 (skip)`)
    continue
  }
  const result = coll.deleteMany({})
  grandTotalDeleted += result.deletedCount
  print(
    `[delete-all-campaign-patches] ${collectionName}: deleted ${result.deletedCount} of ${before}`,
  )
}

print(
  `[delete-all-campaign-patches] done — removed ${grandTotalDeleted} document(s) from ${grandTotalBefore} total across patch collections`,
)
