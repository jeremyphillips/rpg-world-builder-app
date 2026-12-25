import type { ZodType } from 'zod'

import type { FormItem } from '../field-config'
import { evaluateFormSchema } from '../lifecycle/form-schema-evaluator'
import type { FormIssue } from './form-issue.types'
import { mergePresentationIssues } from './merge-presentation-issues.lib'
import { routeFormIssues } from './route-form-issues.lib'

/**
 * Some piped publish schemas stop reporting body issues when mount-synthesized defaults
 * introduce cross-segment refinements. Re-evaluate without keys absent from the session
 * baseline so hoisted identity failures are not dropped.
 */
function normalizePublishSupplementBaseline(
  sessionBaseline: Record<string, unknown>,
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {}
  for (const key of Object.keys(sessionBaseline)) {
    const value = sessionBaseline[key]
    if (value !== undefined) normalized[key] = value
  }
  return normalized
}

function topLevelPublishSupplementKey(path: string): string {
  const dot = path.indexOf('.')
  return dot === -1 ? path : path.slice(0, dot)
}

/** Session baselines omit mount-only segments so piped publish re-eval can surface body issues. */
export function publishSupplementKeyBaseline(
  sessionBaseline: Record<string, unknown>,
  lateBaselinePaths?: ReadonlySet<string>,
): Record<string, unknown> {
  const baseline = normalizePublishSupplementBaseline(sessionBaseline)
  if (!lateBaselinePaths || lateBaselinePaths.size === 0) {
    return baseline
  }
  for (const path of lateBaselinePaths) {
    delete baseline[topLevelPublishSupplementKey(path)]
  }
  return baseline
}

export function supplementPublishInvalidIssues(
  schema: ZodType,
  formValues: Record<string, unknown>,
  fields: FormItem[],
  sessionBaseline: Record<string, unknown>,
  primaryIssues: readonly FormIssue[],
  lateBaselinePaths?: ReadonlySet<string>,
): FormIssue[] {
  const baseline = publishSupplementKeyBaseline(sessionBaseline, lateBaselinePaths)
  const supplementalValues = { ...formValues }
  for (const key of Object.keys(supplementalValues)) {
    if (!Object.prototype.hasOwnProperty.call(baseline, key)) {
      delete supplementalValues[key]
    }
  }

  if (Object.keys(supplementalValues).length === 0) {
    return [...primaryIssues]
  }

  const evaluation = evaluateFormSchema(schema, supplementalValues, {
    items: fields,
    formValues: supplementalValues,
  })
  if (evaluation.kind !== 'invalid' || evaluation.issues.length === 0) {
    return [...primaryIssues]
  }

  const routed = routeFormIssues(evaluation.issues, fields, supplementalValues)
  return mergePresentationIssues(primaryIssues, routed)
}
