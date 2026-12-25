'use client'

import type { FieldError, FieldValues, UseFormReturn } from 'react-hook-form'

import type { FormSchemaEvaluationResult } from './form-evaluation.types'
import { projectIssuesToFieldErrors } from './project-issues-to-field-errors.lib'

function readFieldErrorAtPath(
  errors: ReturnType<typeof projectIssuesToFieldErrors>,
  path: string,
): FieldError | undefined {
  const segments = path.split('.').filter(Boolean)
  let node: unknown = errors
  for (const segment of segments) {
    if (typeof node !== 'object' || node === null) return undefined
    if ('message' in node && segments.length === 1) {
      return node as FieldError
    }
    node = (node as Record<string, unknown>)[segment]
  }
  if (typeof node === 'object' && node !== null && 'message' in node) {
    return node as FieldError
  }
  return undefined
}

/** Progressive publication: scoped RHF writes for the given paths only. */
export function applyScopedFormEvaluation<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  result: FormSchemaEvaluationResult<unknown>,
  paths: readonly string[],
): void {
  if (paths.length === 0) return

  const projected =
    result.kind === 'invalid' ? projectIssuesToFieldErrors(result.issues) : ({} as const)

  for (const path of paths) {
    const fieldError = readFieldErrorAtPath(projected, path)
    if (fieldError?.message) {
      form.setError(path as never, { type: 'validation', message: String(fieldError.message) })
      continue
    }
    const existing = form.getFieldState(path as never).error
    if (existing?.type === 'manual' || existing?.type === 'server') {
      continue
    }
    form.clearErrors(path as never)
  }
}
