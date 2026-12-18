import type { Connection } from 'mongoose'

export declare const OVERLAY_PATCH_COLLECTIONS: readonly [
  'classpatches',
  'subclasspatches',
  'featpatches',
  'spellpatches',
  'equipmentpatches',
  'speciespatches',
  'skillproficiencypatches',
  'monsterpatches',
]

export declare function randomUuidV4(): string

export declare function backfillOverlayPatchGenerations(
  connection: Connection,
  options?: { dryRun?: boolean; randomUuid?: () => string },
): Promise<{ wouldUpdate: number; updated: number }>