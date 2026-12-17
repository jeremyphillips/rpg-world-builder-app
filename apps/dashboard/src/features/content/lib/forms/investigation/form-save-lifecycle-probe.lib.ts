/**
 * Investigation-only hooks for form save lifecycle QA.
 * Gated on `import.meta.env.DEV`, Vitest, or an explicit browser flag.
 */
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import type { FormItem } from '@rpg/ui/form'

import {
  createFormSaveLifecycleCollector,
  type FormSaveLifecycleCollector,
} from './form-save-lifecycle-collector.lib'
import { registerFormSaveLifecyclePersistWindowProbeResolver } from './form-save-lifecycle-persist-window-probe.lib'
import type {
  FormSaveLifecycleDirtyComposition,
  FormSaveLifecycleOutcomeChannel,
  FormSaveLifecycleStageId,
} from './form-save-lifecycle.types'
import {
  FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY,
  FORM_SAVE_LIFECYCLE_WINDOW_KEY,
} from './form-save-lifecycle.types'

let vitestCollector: FormSaveLifecycleCollector | null = null
let devCollector: FormSaveLifecycleCollector | null = null

function isVitestRuntime(): boolean {
  return typeof process !== 'undefined' && process.env.VITEST === 'true'
}

function isBrowserLifecycleFlagEnabled(): boolean {
  if (typeof window === 'undefined') return false
  const enabled = (window as unknown as Record<string, unknown>)[
    FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY
  ]
  return enabled === true
}

/** True when save lifecycle probes should record (never in production bundles). */
export function isFormSaveLifecycleProbeEnabled(): boolean {
  if (!import.meta.env.DEV && !isVitestRuntime()) {
    return false
  }
  if (isVitestRuntime()) {
    return true
  }
  return isBrowserLifecycleFlagEnabled()
}

function resolveCollector(): FormSaveLifecycleCollector | null {
  if (!isFormSaveLifecycleProbeEnabled()) {
    return null
  }
  if (isVitestRuntime()) {
    vitestCollector ??= createFormSaveLifecycleCollector()
    wirePersistWindowProbeResolver(vitestCollector)
    return vitestCollector
  }
  devCollector ??= createFormSaveLifecycleCollector()
  wirePersistWindowProbeResolver(devCollector)
  syncCollectorToWindow(devCollector)
  return devCollector
}

function wirePersistWindowProbeResolver(collector: FormSaveLifecycleCollector): void {
  registerFormSaveLifecyclePersistWindowProbeResolver(() => ({
    appendStageEvent: collector.appendStageEvent.bind(collector),
  }))
}

function syncCollectorToWindow(collector: FormSaveLifecycleCollector): void {
  if (typeof window === 'undefined') return
  const win = window as unknown as Record<string, unknown>
  win[FORM_SAVE_LIFECYCLE_WINDOW_KEY] = {
    getRecords: () => collector.getRecords(),
    clear: () => collector.clear(),
    enable: () => {
      win[FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY] = true
    },
  }
}

/** Vitest-only accessor for the active in-memory collector. */
export function getFormSaveLifecycleProbeCollectorForTests(): FormSaveLifecycleCollector | null {
  return vitestCollector
}

export function resetFormSaveLifecycleProbeForTests(): void {
  vitestCollector?.clear()
  vitestCollector = null
  devCollector?.clear()
  devCollector = null
}

export function registerFormSaveLifecycleDirtyComposition(
  form: UseFormReturn<FieldValues>,
  getter: () => FormSaveLifecycleDirtyComposition | undefined,
): () => void {
  const collector = resolveCollector()
  if (!collector) {
    return () => undefined
  }
  return collector.registerDirtyCompositionGetter(form, getter)
}

export function probeFormSaveLifecycleBegin(input?: {
  contentFamily?: string
  validationIntent?: string
  submittedDocument?: unknown
}): string | undefined {
  const collector = resolveCollector()
  if (!collector) return undefined
  const attemptId = collector.beginAttempt({
    contentFamily: input?.contentFamily,
    validationIntent: input?.validationIntent,
  })
  if (input?.submittedDocument !== undefined) {
    collector.recordStage('submitted-document', input.submittedDocument)
  }
  return attemptId
}

export function probeFormSaveLifecyclePinAttempt(attemptId: string | undefined): void {
  if (!attemptId) return
  resolveCollector()?.pinAttempt(attemptId)
}

export function probeFormSaveLifecycleUnpinAttempt(): void {
  resolveCollector()?.unpinAttempt()
}

export function probeFormSaveLifecycleStage(
  stageId: FormSaveLifecycleStageId,
  payload: unknown,
): void {
  resolveCollector()?.recordStage(stageId, payload)
}

export function probeFormSaveLifecycleOutcome(
  outcomeChannel: FormSaveLifecycleOutcomeChannel,
  errorMessage?: string,
): void {
  const collector = resolveCollector()
  if (!collector) return
  collector.setOutcome(outcomeChannel, errorMessage)
  if (
    outcomeChannel === 'validation-rejection' ||
    outcomeChannel === 'no-op-superseded' ||
    outcomeChannel === 'persistence-failure'
  ) {
    collector.endAttempt()
  }
}

export function probeFormSaveLifecyclePersistSuccess(input: {
  form: UseFormReturn<FieldValues>
  resolverFields?: readonly FormItem[]
  reconstructedDefaults: unknown
  serverEntity: unknown
}): void {
  const collector = resolveCollector()
  if (!collector) return
  collector.recordStage('persistence-outcome', { status: 'ok' })
  collector.recordStage('server-response-entity', input.serverEntity)
  collector.recordStage('reconstructed-defaults', input.reconstructedDefaults)
  collector.setOutcome('baseline-established')
  collector.schedulePostPersistSettle({
    form: input.form as UseFormReturn<FieldValues>,
    resolverFields: input.resolverFields,
  })
}

export function probeFormSaveLifecyclePersistSkipped(input: {
  reason: 'superseded' | 'write-gate'
}): void {
  probeFormSaveLifecycleOutcome(input.reason === 'superseded' ? 'no-op-superseded' : 'write-gate')
}

export function probeFormSaveLifecyclePersistFailure(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error)
  probeFormSaveLifecycleStage('persistence-outcome', { status: 'error', message })
  probeFormSaveLifecycleOutcome('persistence-failure', message)
}

/**
 * Create persist success: records wire outcome and defaults before navigation unmounts the form.
 * Session baseline settle is best-effort; documents when create skips persist baseline reset.
 */
export function probeFormSaveLifecycleDiscardSettle(input: {
  form: UseFormReturn<FieldValues>
  resolverFields?: readonly FormItem[]
}): void {
  const collector = resolveCollector()
  if (!collector) return
  collector.beginAttempt({ validationIntent: 'discard' })
  collector.capturePostPersistSettle(input)
  collector.endAttempt()
}

export function probeFormSaveLifecycleCreatePersistSuccess(input: {
  serverEntity: unknown
  reconstructedDefaults?: unknown
  form?: UseFormReturn<FieldValues>
  resolverFields?: readonly FormItem[]
  navigatesAway?: boolean
}): void {
  const collector = resolveCollector()
  if (!collector) return
  collector.recordStage('persistence-outcome', { status: 'ok' })
  collector.recordStage('server-response-entity', input.serverEntity)
  if (input.reconstructedDefaults !== undefined) {
    collector.recordStage('reconstructed-defaults', input.reconstructedDefaults)
  }
  collector.setOutcome('baseline-established')
  if (input.form) {
    collector.capturePostPersistSettle({
      form: input.form,
      resolverFields: input.resolverFields,
    })
    collector.endAttempt()
    return
  }
  if (input.navigatesAway !== false) {
    collector.recordStage('session-baseline', {
      note: 'create-navigates-without-baseline-reset',
    })
    collector.endAttempt()
  } else {
    collector.endAttempt()
  }
}
