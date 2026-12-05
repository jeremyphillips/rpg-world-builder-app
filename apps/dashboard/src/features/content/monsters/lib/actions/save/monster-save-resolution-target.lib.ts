import { ensureOutcomeSlotsForMethod, normalizeSaveResolutionDraft } from '@rpg/contracts'

type PlainObject = Record<string, unknown>

function isPlainObject(value: unknown): value is PlainObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

type SaveResolutionCarrier = {
  kind?: unknown
  resolution?: unknown
  familyId?: unknown
}

const SAVING_THROW = { kind: 'saving-throw', ability: 'dex' } as const

/** Ensures failed and successful outcome lists exist before the editor mounts. */
export function withSaveOutcomeSlots<T extends SaveResolutionCarrier>(action: T): T {
  if (action.kind !== 'save' || !isPlainObject(action.resolution)) return action
  const outcomes = Array.isArray(action.resolution.outcomes) ? action.resolution.outcomes : []
  return {
    ...action,
    resolution: {
      ...action.resolution,
      outcomes: ensureOutcomeSlotsForMethod(SAVING_THROW, outcomes, (result) => ({
        result,
        effects: [],
      })),
    },
  }
}

/** Strips inactive branches and coerces fixed-area saves before the save editor mounts. */
export function hydrateMonsterSaveResolutionInAction<T extends SaveResolutionCarrier>(
  action: T,
): T {
  if (action.kind !== 'save' || !isPlainObject(action.resolution)) return action
  const familyId = typeof action.familyId === 'string' ? action.familyId : undefined
  return {
    ...action,
    resolution: normalizeSaveResolutionDraft(
      action.resolution,
      { namespace: 'monster-action', definitionId: 'save', familyId },
      { seedTarget: true },
    ),
  }
}
