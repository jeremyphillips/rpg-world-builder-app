'use client'

import * as React from 'react'
import type { FieldValues } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import { applyScopedFormEvaluation } from '../lifecycle/apply-scoped-form-evaluation.client'
import type { FieldCommitRequest } from './field-commit.types'
import { normalizeFieldPathsAsRevealKeys } from '../errors/validation-session-reveal-keys.lib'
import {
  createFieldCommitScheduler,
  type FieldCommitMountReport,
  type FieldCommitMountRelease,
} from './field-commit-scheduler.lib'
import { resolveFieldCommitValidationScope } from './resolve-field-commit-validation-scope.lib'

export type FieldCommitSchedulerContextValue = {
  commitField: (request: FieldCommitRequest) => void
  reportFieldMount: (report: FieldCommitMountReport) => void
  releaseFieldMount: (release: FieldCommitMountRelease) => void
}

const defaultContext: FieldCommitSchedulerContextValue = {
  commitField: () => undefined,
  reportFieldMount: () => undefined,
  releaseFieldMount: () => undefined,
}

export const FieldCommitSchedulerContext =
  React.createContext<FieldCommitSchedulerContextValue>(defaultContext)

export function useFieldCommitScheduler(): FieldCommitSchedulerContextValue {
  return React.useContext(FieldCommitSchedulerContext)
}

export function FieldCommitSchedulerProvider({ children }: { children: React.ReactNode }) {
  const form = useFormContext<FieldValues>()
  const { getValues } = form
  const {
    fields,
    markFieldsRevealed,
    evaluateFormProgressive,
    progressiveValidationEpoch,
    sessionResetGeneration,
  } = useFormUiContext()

  const { shouldSuppressProgressiveMountValidation } = useFormUiContext()

  const depsRef = React.useRef({
    fields,
    markFieldsRevealed,
    getValues,
    evaluateFormProgressive,
    progressiveValidationEpoch,
    form,
    shouldSuppressProgressiveMountValidation,
  })
  depsRef.current = {
    fields,
    markFieldsRevealed,
    getValues,
    evaluateFormProgressive,
    progressiveValidationEpoch,
    form,
    shouldSuppressProgressiveMountValidation,
  }

  const schedulerRef = React.useRef(
    createFieldCommitScheduler<FieldValues>({
      markFieldsRevealed: (paths) => {
        const formValues = depsRef.current.getValues() as Record<string, unknown>
        const normalized = normalizeFieldPathsAsRevealKeys(
          paths,
          depsRef.current.fields,
          formValues,
        )
        depsRef.current.markFieldsRevealed(normalized)
      },
      evaluate: (values) => {
        const evaluate = depsRef.current.evaluateFormProgressive
        if (!evaluate) {
          return { kind: 'parsed', data: values }
        }
        return evaluate(values)
      },
      publishScoped: (result, _scopePaths, authoritativePaths) => {
        if (authoritativePaths.length === 0) return
        applyScopedFormEvaluation(depsRef.current.form, result, authoritativePaths)
      },
      getValues: () => depsRef.current.getValues(),
      getPublicationGeneration: () => depsRef.current.progressiveValidationEpoch,
      resolveValidationScope: (paths) =>
        resolveFieldCommitValidationScope(paths, depsRef.current.fields),
    }),
  )

  React.useLayoutEffect(() => {
    schedulerRef.current.invalidate()
  }, [progressiveValidationEpoch, sessionResetGeneration])

  React.useLayoutEffect(() => () => schedulerRef.current.invalidate(), [])

  const commitField = React.useCallback((request: FieldCommitRequest) => {
    if (depsRef.current.shouldSuppressProgressiveMountValidation()) {
      if (request.revealPaths.length > 0) {
        schedulerRef.current.commit({
          revealPaths: request.revealPaths,
          validationPaths: [],
        })
      }
      return
    }
    schedulerRef.current.commit(request)
  }, [])

  const reportFieldMount = React.useCallback((report: FieldCommitMountReport) => {
    if (depsRef.current.shouldSuppressProgressiveMountValidation()) return
    schedulerRef.current.reportFieldMount(report)
  }, [])

  const releaseFieldMount = React.useCallback((release: FieldCommitMountRelease) => {
    schedulerRef.current.releaseFieldMount(release)
  }, [])

  const value = React.useMemo(
    () => ({ commitField, reportFieldMount, releaseFieldMount }),
    [commitField, reportFieldMount, releaseFieldMount],
  )

  return (
    <FieldCommitSchedulerContext.Provider value={value}>
      {children}
    </FieldCommitSchedulerContext.Provider>
  )
}
