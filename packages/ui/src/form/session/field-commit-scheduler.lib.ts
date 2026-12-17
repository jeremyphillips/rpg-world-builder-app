import type { FieldPath, FieldValues } from 'react-hook-form'

import { fieldCommitScopeKey } from './resolve-field-commit-validation-scope.lib'
import type { FieldCommitRequest } from './field-commit.types'

type ScopeRuntime = {
  generation: number
  inFlightGeneration: number | null
  pendingMicrotask: boolean
  needsRerun: boolean
  latestValidationPaths: readonly string[]
}

export type FieldCommitSchedulerDeps<TFieldValues extends FieldValues> = {
  markFieldsRevealed: (paths: readonly string[]) => void
  trigger: (
    name?: FieldPath<TFieldValues> | FieldPath<TFieldValues>[] | readonly FieldPath<TFieldValues>[],
    options?: { shouldFocus?: boolean },
  ) => Promise<boolean>
  getValues: () => TFieldValues
}

export function createFieldCommitScheduler<TFieldValues extends FieldValues>(
  deps: FieldCommitSchedulerDeps<TFieldValues>,
) {
  const scopes = new Map<string, ScopeRuntime>()

  const runValidation = (scopeKey: string, generation: number) => {
    const state = scopes.get(scopeKey)
    if (!state || state.inFlightGeneration !== null) return

    state.needsRerun = false
    state.inFlightGeneration = generation
    const paths = state.latestValidationPaths
    deps.getValues()

    const triggerArg =
      paths.length === 1
        ? (paths[0] as FieldPath<TFieldValues>)
        : ([...paths] as FieldPath<TFieldValues>[])

    void deps.trigger(triggerArg, { shouldFocus: false }).finally(() => {
      const current = scopes.get(scopeKey)
      if (!current) return
      if (current.inFlightGeneration !== generation) return

      current.inFlightGeneration = null
      if (current.generation > generation || current.needsRerun) {
        scheduleValidation(scopeKey)
      }
    })
  }

  const scheduleValidation = (scopeKey: string) => {
    const state = scopes.get(scopeKey)
    if (!state) return

    if (state.inFlightGeneration !== null) {
      state.needsRerun = true
      return
    }

    if (state.pendingMicrotask) return
    state.pendingMicrotask = true

    queueMicrotask(() => {
      const current = scopes.get(scopeKey)
      if (!current) return
      current.pendingMicrotask = false
      runValidation(scopeKey, current.generation)
    })
  }

  const commit = ({ revealPaths, validationPaths }: FieldCommitRequest) => {
    if (revealPaths.length > 0) {
      deps.markFieldsRevealed(revealPaths)
    }
    if (validationPaths.length === 0) return

    const scopeKey = fieldCommitScopeKey(validationPaths)
    let state = scopes.get(scopeKey)
    if (!state) {
      state = {
        generation: 0,
        inFlightGeneration: null,
        pendingMicrotask: false,
        needsRerun: false,
        latestValidationPaths: validationPaths,
      }
      scopes.set(scopeKey, state)
    }

    state.latestValidationPaths = validationPaths
    state.generation += 1
    scheduleValidation(scopeKey)
  }

  return { commit }
}
