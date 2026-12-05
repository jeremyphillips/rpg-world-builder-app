import type { ResolutionOutcomeResult } from '../../../../vocab/resolution'

// ---------------------------------------------------------------------------
// Authoring UI labels for method-derived outcome groups.
// ---------------------------------------------------------------------------

export const RESOLUTION_OUTCOME_AUTHORING_LABELS = {
  applied: 'Applied automatically',
  hit: 'On hit',
  miss: 'On miss',
  'failed-save': 'On failed save',
  'successful-save': 'On successful save',
  'failed-or-successful-save': 'On failure or success',
} as const satisfies Record<ResolutionOutcomeResult, string>

/** Visible label for an outcome group in the resolution authoring UI. */
export function getResolutionOutcomeAuthoringLabel(result: string): string {
  return RESOLUTION_OUTCOME_AUTHORING_LABELS[result as ResolutionOutcomeResult] ?? result
}

/** Conventional primary branch per method — used for non-blocking authoring warnings. */
export const RESOLUTION_CONVENTIONAL_PRIMARY_OUTCOME = {
  automatic: 'applied',
  attack: 'hit',
  'saving-throw': 'failed-save',
} as const satisfies Record<string, ResolutionOutcomeResult>
