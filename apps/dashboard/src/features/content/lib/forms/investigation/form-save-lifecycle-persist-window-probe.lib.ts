/**
 * Investigation-only probes for persist-window refs (superseded flag, persisting counter).
 */
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { getFormSessionBaseline } from '@rpg/ui/form'

import { FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY } from './form-save-lifecycle.types'

function isPersistWindowProbeEnabled(): boolean {
  if (!import.meta.env.DEV && !(typeof process !== 'undefined' && process.env.VITEST === 'true')) {
    return false
  }
  if (typeof process !== 'undefined' && process.env.VITEST === 'true') {
    return true
  }
  if (typeof window === 'undefined') return false
  return (
    (window as unknown as Record<string, unknown>)[FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY] === true
  )
}

export type FormSaveLifecyclePersistSupersededMutation = {
  at: string
  mutation: 'set-true' | 'set-false'
  provenance: string
  lifecycleStage: 'commit' | 'persist' | 'reset' | 'hydrate' | 'watch'
  watchKind?: 'whole-form' | 'named-field'
  watchFieldName?: string
  stamp: number
  persistingRef: number
  commitPipelineActive: boolean
  baselineResetPending?: boolean
  acknowledgedResetEpoch?: boolean
  persistSupersededBefore: boolean
  attempt?: { stamp: number; attemptId?: number }
  sessionBaselineGeneration?: number
}

export type FormSaveLifecyclePersistWindowTransition = {
  at: string
  transition:
    | 'persisting-enter'
    | 'persisting-exit'
    | 'commit-pipeline-enter'
    | 'commit-pipeline-exit'
  provenance: string
  persistingRef: number
  persistSuperseded: boolean
  stamp: number
}

type CollectorAppend = {
  appendStageEvent: (
    stageId: 'persist-superseded-mutation' | 'persist-window-transition',
    payload: unknown,
  ) => void
}

let resolveCollectorAppend: (() => CollectorAppend | null) | null = null

/** Wired from form-save-lifecycle-probe.lib to avoid circular imports. */
export function registerFormSaveLifecyclePersistWindowProbeResolver(
  resolver: () => CollectorAppend | null,
): void {
  resolveCollectorAppend = resolver
}

function sessionGeneration(form?: UseFormReturn<FieldValues>): number | undefined {
  if (!form) return undefined
  const baseline = getFormSessionBaseline(form.control)
  return baseline?.generation
}

export function probeFormSaveLifecyclePersistSupersededMutation(
  input: Omit<FormSaveLifecyclePersistSupersededMutation, 'at' | 'sessionBaselineGeneration'> & {
    form?: UseFormReturn<FieldValues>
  },
): void {
  if (!isPersistWindowProbeEnabled()) return
  const collector = resolveCollectorAppend?.()
  if (!collector) return
  const { form, ...rest } = input
  collector.appendStageEvent('persist-superseded-mutation', {
    ...rest,
    at: new Date().toISOString(),
    sessionBaselineGeneration: sessionGeneration(form),
  } satisfies FormSaveLifecyclePersistSupersededMutation)
}

export function probeFormSaveLifecyclePersistWindowTransition(
  input: Omit<FormSaveLifecyclePersistWindowTransition, 'at'>,
): void {
  if (!isPersistWindowProbeEnabled()) return
  const collector = resolveCollectorAppend?.()
  if (!collector) return
  collector.appendStageEvent('persist-window-transition', {
    ...input,
    at: new Date().toISOString(),
  } satisfies FormSaveLifecyclePersistWindowTransition)
}
