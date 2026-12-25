import type { Control, FieldValues } from 'react-hook-form'

import type { FormItem } from '../field-config'
import { applyScopedFormEvaluation } from '../lifecycle/apply-scoped-form-evaluation.client'
import type { FormSchemaEvaluationResult } from '../lifecycle/form-evaluation.types'
import { normalizeFieldPathsAsRevealKeys } from '../errors/validation-session-reveal-keys.lib'
import { createFieldCommitScheduler, type FieldCommitScheduler } from './field-commit-scheduler.lib'
import { resolveFieldCommitValidationScope } from './resolve-field-commit-validation-scope.lib'
import type { UseFormReturn } from 'react-hook-form'

export type FieldCommitSchedulerLiveDeps<TFieldValues extends FieldValues> = {
  fields: readonly FormItem[]
  markFieldsRevealed: (paths: readonly string[]) => void
  getValues: () => TFieldValues
  evaluateFormProgressive:
    | ((values: TFieldValues) => FormSchemaEvaluationResult<unknown>)
    | undefined
  progressiveValidationEpoch: number
  form: UseFormReturn<TFieldValues>
  shouldSuppressProgressiveMountValidation: () => boolean
}

const liveDepsByControl = new WeakMap<
  Control<FieldValues>,
  FieldCommitSchedulerLiveDeps<FieldValues>
>()

export function bindFieldCommitSchedulerLiveDeps<TFieldValues extends FieldValues>(
  control: Control<TFieldValues>,
  deps: FieldCommitSchedulerLiveDeps<TFieldValues>,
): void {
  liveDepsByControl.set(
    control as Control<FieldValues>,
    deps as FieldCommitSchedulerLiveDeps<FieldValues>,
  )
}

function readLiveDeps<TFieldValues extends FieldValues>(
  control: Control<TFieldValues>,
): FieldCommitSchedulerLiveDeps<TFieldValues> {
  const deps = liveDepsByControl.get(control as Control<FieldValues>)
  if (!deps) {
    throw new Error('Field commit scheduler live deps are not bound for this form control')
  }
  return deps as FieldCommitSchedulerLiveDeps<TFieldValues>
}

export function createBoundFieldCommitScheduler<TFieldValues extends FieldValues>(
  control: Control<TFieldValues>,
): FieldCommitScheduler {
  return createFieldCommitScheduler<TFieldValues>({
    markFieldsRevealed: (paths) => {
      const deps = readLiveDeps(control)
      const formValues = deps.getValues() as Record<string, unknown>
      const normalized = normalizeFieldPathsAsRevealKeys(paths, deps.fields, formValues)
      deps.markFieldsRevealed(normalized)
    },
    evaluate: (values) => {
      const evaluate = readLiveDeps(control).evaluateFormProgressive
      if (!evaluate) {
        return { kind: 'parsed', data: values }
      }
      return evaluate(values)
    },
    publishScoped: (result, _scopePaths, authoritativePaths) => {
      if (authoritativePaths.length === 0) return
      const deps = readLiveDeps(control)
      applyScopedFormEvaluation(deps.form, result, authoritativePaths)
    },
    getValues: () => readLiveDeps(control).getValues(),
    getPublicationGeneration: () => readLiveDeps(control).progressiveValidationEpoch,
    resolveValidationScope: (paths) =>
      resolveFieldCommitValidationScope(paths, readLiveDeps(control).fields),
    shouldSuppressPublication: () =>
      readLiveDeps(control).shouldSuppressProgressiveMountValidation(),
  })
}
