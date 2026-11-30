import {
  ensureOutcomeSlotsForMethod,
  findOutcomeByResult,
  getOutcomeResultsForMethod,
  hasMeaningfulOutcomeContent,
  hasMeaningfulRepeatSaveSecondFailure,
  normalizeOutcomeOrder,
  stripEmptyOutcomeSlots,
  type OrderedEffect,
  type RepeatSave,
  type ResolutionApplicationAmount,
  type ResolutionEffectId,
  type ResolutionOutcomeResult,
} from '@rpg/contracts'

export type SavingThrowEffectReference = {
  kind: 'effect-reference'
  effectId: ResolutionEffectId
  amount: ResolutionApplicationAmount
}

export type SavingThrowOutcome = {
  result: ResolutionOutcomeResult
  effects?: Array<SavingThrowEffectReference | OrderedEffect>
  repeatSave?: RepeatSave
}

/** @deprecated Prefer `SavingThrowEffectReference`. */
export type MonsterSaveEffectReference = SavingThrowEffectReference

/** @deprecated Prefer `SavingThrowOutcome`. */
export type MonsterSaveOutcome = SavingThrowOutcome

const SAVING_THROW_METHOD = { kind: 'saving-throw' } as const

const SAVING_THROW_RESULTS = getOutcomeResultsForMethod(SAVING_THROW_METHOD)

/** Stable only because `ensureOutcomeSlotsForMethod` rebuilds this order. */
export const MONSTER_SAVE_FAILED_OUTCOME_INDEX = SAVING_THROW_RESULTS.indexOf('failed-save')
export const MONSTER_SAVE_SUCCESS_OUTCOME_INDEX = SAVING_THROW_RESULTS.indexOf('successful-save')

export const MONSTER_SAVE_OUTCOMES_PATH = 'resolution.outcomes'

export function monsterSaveOutcomeEffectsPath(outcomeIndex: number): string {
  return `${MONSTER_SAVE_OUTCOMES_PATH}.${outcomeIndex}.effects`
}

export const MONSTER_SAVE_FAILED_EFFECTS_PATH = monsterSaveOutcomeEffectsPath(
  MONSTER_SAVE_FAILED_OUTCOME_INDEX,
)
export const MONSTER_SAVE_SUCCESS_EFFECTS_PATH = monsterSaveOutcomeEffectsPath(
  MONSTER_SAVE_SUCCESS_OUTCOME_INDEX,
)
export const MONSTER_SAVE_REPEAT_PATH = `${MONSTER_SAVE_OUTCOMES_PATH}.${MONSTER_SAVE_FAILED_OUTCOME_INDEX}.repeatSave`
export const MONSTER_SAVE_SECOND_FAILURE_EFFECTS_PATH = `${MONSTER_SAVE_REPEAT_PATH}.secondFailure.effects`

export function saveOutcomesPath(namePrefix: string): string {
  return namePrefix ? `${namePrefix}.${MONSTER_SAVE_OUTCOMES_PATH}` : MONSTER_SAVE_OUTCOMES_PATH
}

export function saveWatchPath(namePrefix: string, suffix: string): string {
  return namePrefix ? `${namePrefix}.${suffix}` : suffix
}

function isSaveOutcome(value: unknown): value is SavingThrowOutcome {
  if (!value || typeof value !== 'object') return false
  return typeof (value as SavingThrowOutcome).result === 'string'
}

export function readSavingThrowOutcomes(value: unknown): SavingThrowOutcome[] {
  if (!Array.isArray(value)) return []
  return value.filter(isSaveOutcome)
}

/** @deprecated Prefer `readSavingThrowOutcomes`. */
export const readMonsterSaveOutcomes = readSavingThrowOutcomes

function slotSavingThrowOutcomes(outcomes: readonly SavingThrowOutcome[]): SavingThrowOutcome[] {
  return ensureOutcomeSlotsForMethod(SAVING_THROW_METHOD, outcomes, (result) => ({
    result,
    effects: [],
  }))
}

type LibraryEffect = { id?: string; kind?: string; damageType?: string }

export function readResolutionEffects(effects: unknown): LibraryEffect[] {
  if (!Array.isArray(effects)) return []
  return effects.filter(
    (effect): effect is LibraryEffect => Boolean(effect) && typeof effect === 'object',
  )
}

/** Drops empty method slots and restores saving-throw order. Keeps dangling references. */
export function normalizeSavingThrowOutcomes(value: unknown): SavingThrowOutcome[] {
  return stripEmptyOutcomeSlots(
    normalizeOutcomeOrder(SAVING_THROW_METHOD, readSavingThrowOutcomes(value)),
  )
}

/** @deprecated Prefer `normalizeSavingThrowOutcomes`. */
export const normalizeMonsterSaveOutcomes = normalizeSavingThrowOutcomes

/** Keeps required failed/success slots in the editor even when normalize would strip empties. */
export function ensureSavingThrowOutcomeSlots(
  outcomes: readonly SavingThrowOutcome[],
): SavingThrowOutcome[] {
  return slotSavingThrowOutcomes(outcomes)
}

/** @deprecated Prefer `ensureSavingThrowOutcomeSlots`. */
export const ensureMonsterSaveOutcomeSlots = ensureSavingThrowOutcomeSlots

export function savingThrowFailedOutcomeIndex(
  outcomes: readonly SavingThrowOutcome[],
): number | undefined {
  const index = ensureSavingThrowOutcomeSlots(outcomes).findIndex(
    (outcome) => outcome.result === 'failed-save',
  )
  return index >= 0 ? index : undefined
}

/** @deprecated Prefer `savingThrowFailedOutcomeIndex`. */
export const monsterSaveFailedOutcomeIndex = savingThrowFailedOutcomeIndex

export function savingThrowSuccessfulOutcomeIndex(
  outcomes: readonly SavingThrowOutcome[],
): number | undefined {
  const index = ensureSavingThrowOutcomeSlots(outcomes).findIndex(
    (outcome) => outcome.result === 'successful-save',
  )
  return index >= 0 ? index : undefined
}

/** @deprecated Prefer `savingThrowSuccessfulOutcomeIndex`. */
export const monsterSaveSuccessfulOutcomeIndex = savingThrowSuccessfulOutcomeIndex

export function savingThrowFailureOrSuccessOutcomeIndex(
  outcomes: readonly SavingThrowOutcome[],
): number | undefined {
  const index = readSavingThrowOutcomes(outcomes).findIndex(
    (outcome) => outcome.result === 'failed-or-successful-save',
  )
  return index >= 0 ? index : undefined
}

/** @deprecated Prefer `savingThrowFailureOrSuccessOutcomeIndex`. */
export const monsterSaveFailureOrSuccessOutcomeIndex = savingThrowFailureOrSuccessOutcomeIndex

/** An author-opened shell has timing. A mounted `{}` does not. */
export function repeatSaveShellIsOpen(repeatSave: unknown): boolean {
  if (!repeatSave || typeof repeatSave !== 'object') return false
  const timing = (repeatSave as RepeatSave).timing
  if (!timing || typeof timing !== 'object') return false
  return (
    typeof timing.participant === 'string' &&
    typeof timing.boundary === 'string' &&
    typeof timing.which === 'string'
  )
}

/** Hosts that include repeat mechanics always show the add affordance (expanded shell is separate). */
export function shouldShowSaveRepeatSaveAuthoring(): boolean {
  return true
}

function failureOrSuccessNote(outcome: SavingThrowOutcome | undefined): string {
  const note = outcome?.effects?.find((effect) => effect.kind === 'note')
  return note && note.kind === 'note' ? note.description : ''
}

export function savingThrowFailureOrSuccessNote(outcomes: readonly SavingThrowOutcome[]): string {
  return failureOrSuccessNote(findOutcomeByResult(outcomes, 'failed-or-successful-save'))
}

/** @deprecated Prefer `savingThrowFailureOrSuccessNote`. */
export const monsterSaveFailureOrSuccessNote = savingThrowFailureOrSuccessNote

export function appendSavingThrowSharedOutcomeRow(
  outcomes: readonly SavingThrowOutcome[],
): SavingThrowOutcome[] {
  const slotted = ensureSavingThrowOutcomeSlots(outcomes)
  if (findOutcomeByResult(slotted, 'failed-or-successful-save')) {
    return slotted
  }
  return [...slotted, { result: 'failed-or-successful-save', effects: [] }]
}

export function withSavingThrowFailureOrSuccessOutcome(
  outcomes: readonly SavingThrowOutcome[],
  note: string,
): SavingThrowOutcome[] {
  const trimmed = note.trim()
  const slotted = slotSavingThrowOutcomes(outcomes)
  const existing = findOutcomeByResult(slotted, 'failed-or-successful-save')
  if (!trimmed) {
    return slotted.filter((outcome) => outcome.result !== 'failed-or-successful-save')
  }
  const rest = (existing?.effects ?? []).filter((effect) => effect.kind !== 'note')
  const next: SavingThrowOutcome = {
    result: 'failed-or-successful-save',
    effects: [...rest, { kind: 'note', description: trimmed }],
  }
  const without = slotted.filter((outcome) => outcome.result !== 'failed-or-successful-save')
  return [...without, next]
}

/** @deprecated Prefer `withSavingThrowFailureOrSuccessOutcome`. */
export const withMonsterSaveFailureOrSuccessOutcome = withSavingThrowFailureOrSuccessOutcome

export function withSavingThrowRepeatSave(
  outcomes: readonly SavingThrowOutcome[],
  repeatSave: RepeatSave | undefined,
): SavingThrowOutcome[] {
  return slotSavingThrowOutcomes(outcomes).map((outcome) => {
    if (outcome.result !== 'failed-save') return outcome
    if (!repeatSave) {
      const { repeatSave: _removed, ...rest } = outcome
      return rest
    }
    return { ...outcome, repeatSave }
  })
}

/** @deprecated Prefer `withSavingThrowRepeatSave`. */
export const withMonsterSaveRepeatSave = withSavingThrowRepeatSave

export const DEFAULT_REPEAT_SAVE_TIMING: RepeatSave['timing'] = {
  participant: 'target',
  boundary: 'end',
  which: 'next',
}

export function defaultRepeatSaveShell(): RepeatSave {
  return {
    timing: DEFAULT_REPEAT_SAVE_TIMING,
    successOnRepeatEndsEffect: true,
    secondFailure: {},
  }
}

export function repeatSaveRemovalNeedsConfirm(repeatSave: RepeatSave | undefined): boolean {
  if (!repeatSave) return false
  if (repeatSave.eligibilityNote?.trim()) return true
  return hasMeaningfulRepeatSaveSecondFailure(repeatSave.secondFailure)
}

export function failureOrSuccessRemovalNeedsConfirm(
  outcomes: readonly SavingThrowOutcome[],
): boolean {
  const outcome = findOutcomeByResult(outcomes, 'failed-or-successful-save')
  if (!outcome) return false
  return hasMeaningfulOutcomeContent(outcome)
}
