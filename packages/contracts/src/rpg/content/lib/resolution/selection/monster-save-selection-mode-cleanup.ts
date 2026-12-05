import type { ResolutionSelectionMode } from '../../../../vocab/resolution'

import {
  coerceRegisteredFixedAreaSaveResolution,
  isMonsterFixedAreaSaveFamily,
} from '../envelope-save/fixed-area-save-family'

type MonsterSaveSelectionMode = Extract<ResolutionSelectionMode, 'targets' | 'self'>

type MutableMonsterSaveResolution = {
  selectionMode?: ResolutionSelectionMode
  target?: unknown
  origin?: unknown
  areaOfEffect?: unknown
  occupantRequirements?: unknown
}

const MONSTER_SAVE_SELECTION_MODES = [
  'targets',
  'self',
] as const satisfies readonly MonsterSaveSelectionMode[]

function isMonsterSaveSelectionMode(value: unknown): value is MonsterSaveSelectionMode {
  return (
    typeof value === 'string' && (MONSTER_SAVE_SELECTION_MODES as readonly string[]).includes(value)
  )
}

/** Inactive resolution keys for segmented monster saves (includes occupantRequirements on targets mode). */
export function inactiveMonsterSaveResolutionFields(
  selectionMode: MonsterSaveSelectionMode,
): readonly string[] {
  switch (selectionMode) {
    case 'targets':
      return ['areaOfEffect', 'origin', 'occupantRequirements']
    case 'self':
      return ['target', 'origin']
    default: {
      const _exhaustive: never = selectionMode
      return _exhaustive
    }
  }
}

/** Form paths to unregister when `selectionMode` changes on a save row (relative to the action path prefix). */
export function inactiveMonsterSaveResolutionClearPaths(
  selectionMode: MonsterSaveSelectionMode,
  resolutionPrefix = 'resolution',
): readonly string[] {
  return inactiveMonsterSaveResolutionFields(selectionMode).map(
    (field) => `${resolutionPrefix}.${field}`,
  )
}

function resolutionHasInactiveBranch(
  resolution: Record<string, unknown>,
  selectionMode: MonsterSaveSelectionMode,
): boolean {
  return inactiveMonsterSaveResolutionFields(selectionMode).some(
    (field) => resolution[field] !== undefined,
  )
}

/** Drops branches that cannot belong to the active segmented save mode. */
export function stripInactiveMonsterSaveResolutionBranches<T extends MutableMonsterSaveResolution>(
  resolution: T,
): T {
  const selectionMode = resolution.selectionMode
  if (!isMonsterSaveSelectionMode(selectionMode)) return resolution

  const next = { ...resolution }
  for (const field of inactiveMonsterSaveResolutionFields(selectionMode)) {
    if (field in next) delete (next as Record<string, unknown>)[field]
  }
  return next
}

/** Hydration and normalize: coerce fixed-area families, then strip inactive segmented branches. */
export function normalizeMonsterSaveResolutionForLifecycle<T extends MutableMonsterSaveResolution>(
  resolution: T,
  familyId: string | undefined,
): T {
  let next = resolution
  if (isMonsterFixedAreaSaveFamily(familyId)) {
    next = coerceRegisteredFixedAreaSaveResolution(next)
  }
  return stripInactiveMonsterSaveResolutionBranches(next)
}

export function monsterSaveResolutionNeedsInactiveBranchClear(
  resolution: unknown,
  selectionMode: MonsterSaveSelectionMode,
): boolean {
  if (!resolution || typeof resolution !== 'object' || Array.isArray(resolution)) return false
  return resolutionHasInactiveBranch(resolution as Record<string, unknown>, selectionMode)
}
