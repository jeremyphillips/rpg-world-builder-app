'use client'

import * as React from 'react'
import type { FieldValues } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import type { FieldCommitRequest } from './field-commit.types'
import { normalizeFieldPathsAsRevealKeys } from '../errors/validation-session-reveal-keys.lib'
import { createFieldCommitScheduler } from './field-commit-scheduler.lib'

export type FieldCommitSchedulerContextValue = {
  commitField: (request: FieldCommitRequest) => void
}

const defaultContext: FieldCommitSchedulerContextValue = {
  commitField: () => undefined,
}

export const FieldCommitSchedulerContext =
  React.createContext<FieldCommitSchedulerContextValue>(defaultContext)

export function useFieldCommitScheduler(): FieldCommitSchedulerContextValue {
  return React.useContext(FieldCommitSchedulerContext)
}

export function FieldCommitSchedulerProvider({ children }: { children: React.ReactNode }) {
  const { trigger, getValues } = useFormContext<FieldValues>()
  const { fields, markFieldsRevealed } = useFormUiContext()

  const depsRef = React.useRef({ fields, markFieldsRevealed, trigger, getValues })
  depsRef.current = { fields, markFieldsRevealed, trigger, getValues }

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
      trigger: (...args) => depsRef.current.trigger(...args),
      getValues: () => depsRef.current.getValues(),
    }),
  )

  const commitField = React.useCallback((request: FieldCommitRequest) => {
    schedulerRef.current.commit(request)
  }, [])

  const value = React.useMemo(() => ({ commitField }), [commitField])

  return (
    <FieldCommitSchedulerContext.Provider value={value}>
      {children}
    </FieldCommitSchedulerContext.Provider>
  )
}
