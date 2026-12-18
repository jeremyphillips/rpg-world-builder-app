export const OVERLAY_PATCH_COLLECTIONS = [
  'classpatches',
  'subclasspatches',
  'featpatches',
  'spellpatches',
  'equipmentpatches',
  'speciespatches',
  'skillproficiencypatches',
  'monsterpatches',
]

export function randomUuidV4() {
  return crypto.randomUUID()
}

/**
 * @param {import('mongoose').Connection} connection
 * @param {{ dryRun?: boolean, randomUuid?: () => string }} [options]
 */
export async function backfillOverlayPatchGenerations(connection, options = {}) {
  const dryRun = options.dryRun ?? false
  const randomUuid = options.randomUuid ?? randomUuidV4

  let wouldUpdate = 0
  let updated = 0

  for (const collectionName of OVERLAY_PATCH_COLLECTIONS) {
    const coll = connection.collection(collectionName)
    const missing = await coll.countDocuments({ generation: { $exists: false } })
    if (missing === 0) continue

    if (dryRun) {
      wouldUpdate += missing
      continue
    }

    const cursor = coll.find({ generation: { $exists: false } }, { projection: { _id: 1 } })
    for await (const doc of cursor) {
      const result = await coll.updateOne(
        { _id: doc._id, generation: { $exists: false } },
        { $set: { generation: randomUuid() } },
      )
      updated += result.modifiedCount
    }
  }

  return { wouldUpdate, updated }
}
