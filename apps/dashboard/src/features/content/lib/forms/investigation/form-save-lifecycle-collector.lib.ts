import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { getFormSessionBaseline, isFormInstanceDiverged, type FormItem } from '@rpg/ui/form'

import { buildFormSaveLifecyclePathDivergenceReport } from './form-save-lifecycle-divergence.lib'
import type {
  FormSaveLifecycleAttemptRecord,
  FormSaveLifecycleDirtyComposition,
  FormSaveLifecycleOutcomeChannel,
  FormSaveLifecycleStageId,
} from './form-save-lifecycle.types'

const DEFAULT_RING_CAPACITY = 32

function cloneCaptureValue<T>(value: T): T {
  try {
    return structuredClone(value)
  } catch {
    return JSON.parse(JSON.stringify(value)) as T
  }
}

export type FormSaveLifecycleCollectorOptions = {
  ringCapacity?: number
}

export function createFormSaveLifecycleCollector(options?: FormSaveLifecycleCollectorOptions) {
  const ringCapacity = options?.ringCapacity ?? DEFAULT_RING_CAPACITY
  const records: FormSaveLifecycleAttemptRecord[] = []
  let activeAttemptId: string | null = null
  /** Pins probe writes to a commit attempt while persist runs (overlapping submits). */
  let pinnedAttemptId: string | null = null
  const dirtyCompositionGetters = new WeakMap<
    UseFormReturn<FieldValues>,
    Set<() => FormSaveLifecycleDirtyComposition | undefined>
  >()

  function resolveDirtyComposition(
    form: UseFormReturn<FieldValues>,
    resolverFields?: readonly FormItem[],
  ): FormSaveLifecycleDirtyComposition {
    let composition: FormSaveLifecycleDirtyComposition = {
      bodyDirty: isFormInstanceDiverged(form, resolverFields),
    }
    const getters = dirtyCompositionGetters.get(form)
    if (!getters) {
      return composition
    }
    for (const getter of getters) {
      const partial = getter()
      if (partial) {
        composition = { ...composition, ...partial }
      }
    }
    return composition
  }

  function pushRecord(record: FormSaveLifecycleAttemptRecord): void {
    records.push(record)
    if (records.length > ringCapacity) {
      records.shift()
    }
  }

  function beginAttempt(meta?: { contentFamily?: string; validationIntent?: string }): string {
    const attemptId = `save-${Date.now()}-${records.length + 1}`
    activeAttemptId = attemptId
    pushRecord({
      attemptId,
      startedAt: new Date().toISOString(),
      contentFamily: meta?.contentFamily,
      validationIntent: meta?.validationIntent,
      stages: {},
    })
    return attemptId
  }

  function resolveTargetAttemptId(): string | null {
    return pinnedAttemptId ?? activeAttemptId
  }

  function findActiveRecord(): FormSaveLifecycleAttemptRecord | undefined {
    const targetId = resolveTargetAttemptId()
    if (!targetId) return undefined
    return records.find((record) => record.attemptId === targetId)
  }

  function pinAttempt(attemptId: string): void {
    pinnedAttemptId = attemptId
  }

  function unpinAttempt(): void {
    pinnedAttemptId = null
  }

  function recordStage(stageId: FormSaveLifecycleStageId, payload: unknown): void {
    const record = findActiveRecord()
    if (!record) return
    record.stages[stageId] = cloneCaptureValue(payload)
  }

  function appendStageEvent(stageId: FormSaveLifecycleStageId, payload: unknown): void {
    const record = findActiveRecord()
    if (!record) return
    const cloned = cloneCaptureValue(payload)
    const existing = record.stages[stageId]
    if (Array.isArray(existing)) {
      existing.push(cloned)
      return
    }
    if (existing !== undefined) {
      record.stages[stageId] = [existing, cloned]
      return
    }
    record.stages[stageId] = [cloned]
  }

  function setOutcome(
    outcomeChannel: FormSaveLifecycleOutcomeChannel,
    errorMessage?: string,
  ): void {
    const record = findActiveRecord()
    if (!record) return
    record.outcomeChannel = outcomeChannel
    if (errorMessage) {
      record.errorMessage = errorMessage
    }
  }

  function endAttempt(): void {
    activeAttemptId = null
  }

  function registerDirtyCompositionGetter(
    form: UseFormReturn<FieldValues>,
    getter: () => FormSaveLifecycleDirtyComposition | undefined,
  ): () => void {
    let getters = dirtyCompositionGetters.get(form)
    if (!getters) {
      getters = new Set()
      dirtyCompositionGetters.set(form, getters)
    }
    getters.add(getter)
    return () => {
      getters.delete(getter)
      if (getters.size === 0) {
        dirtyCompositionGetters.delete(form)
      }
    }
  }

  function capturePostPersistSettle(input: {
    form: UseFormReturn<FieldValues>
    resolverFields?: readonly FormItem[]
  }): void {
    const record = findActiveRecord()
    if (!record) return

    const sessionBaseline = getFormSessionBaseline(input.form.control)?.baseline
    recordStage('session-baseline', sessionBaseline)

    const settledLive = cloneCaptureValue(input.form.getValues())
    recordStage('settled-live-values', settledLive)

    const composition = resolveDirtyComposition(input.form, input.resolverFields)
    record.dirtyComposition = composition
    recordStage('dirty-composition', composition)

    if (sessionBaseline !== undefined) {
      const divergence = buildFormSaveLifecyclePathDivergenceReport({
        baseline: sessionBaseline,
        settledLive,
        items: input.resolverFields,
      })
      if (divergence.length > 0) {
        recordStage('path-divergence-report', divergence)
      }
    }
  }

  function schedulePostPersistSettle(input: {
    form: UseFormReturn<FieldValues>
    resolverFields?: readonly FormItem[]
  }): void {
    queueMicrotask(() => {
      capturePostPersistSettle(input)
      endAttempt()
    })
  }

  return {
    beginAttempt,
    pinAttempt,
    unpinAttempt,
    recordStage,
    appendStageEvent,
    setOutcome,
    endAttempt,
    registerDirtyCompositionGetter,
    capturePostPersistSettle,
    schedulePostPersistSettle,
    getRecords: () => [...records],
    clear: () => {
      records.length = 0
      activeAttemptId = null
      pinnedAttemptId = null
    },
  }
}

export type FormSaveLifecycleCollector = ReturnType<typeof createFormSaveLifecycleCollector>
