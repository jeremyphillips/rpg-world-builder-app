'use client'

import * as React from 'react'
import type { FieldValues } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import type { FieldCommitRequest } from './field-commit.types'
import type { FieldCommitMountReport, FieldCommitMountRelease } from './field-commit-scheduler.lib'
import {
  bindFieldCommitSchedulerLiveDeps,
  createBoundFieldCommitScheduler,
} from './field-commit-scheduler-bound.lib'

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
  const { getValues, control } = form
  const {
    fields,
    markFieldsRevealed,
    evaluateFormProgressive,
    progressiveValidationEpoch,
    sessionResetGeneration,
  } = useFormUiContext()

  const { shouldSuppressProgressiveMountValidation } = useFormUiContext()

  bindFieldCommitSchedulerLiveDeps(control, {
    fields,
    markFieldsRevealed,
    getValues,
    evaluateFormProgressive,
    progressiveValidationEpoch,
    form,
    shouldSuppressProgressiveMountValidation,
  })

  const [scheduler] = React.useState(() => createBoundFieldCommitScheduler(control))

  React.useLayoutEffect(() => {
    scheduler.invalidate()
  }, [progressiveValidationEpoch, sessionResetGeneration, scheduler])

  React.useLayoutEffect(() => () => scheduler.invalidate(), [scheduler])

  const commitField = React.useCallback(
    (request: FieldCommitRequest) => {
      if (shouldSuppressProgressiveMountValidation()) {
        if (request.revealPaths.length > 0) {
          scheduler.commit({
            revealPaths: request.revealPaths,
            validationPaths: [],
          })
        }
        return
      }
      scheduler.commit(request)
    },
    [scheduler, shouldSuppressProgressiveMountValidation],
  )

  const reportFieldMount = React.useCallback(
    (report: FieldCommitMountReport) => {
      if (shouldSuppressProgressiveMountValidation()) return
      scheduler.reportFieldMount(report)
    },
    [scheduler, shouldSuppressProgressiveMountValidation],
  )

  const releaseFieldMount = React.useCallback(
    (release: FieldCommitMountRelease) => {
      scheduler.releaseFieldMount(release)
    },
    [scheduler],
  )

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
