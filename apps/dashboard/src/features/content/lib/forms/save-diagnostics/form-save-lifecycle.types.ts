/** Investigation-only save lifecycle capture — not a production contract. */

export type FormSaveLifecycleOutcomeChannel =
  | 'validation-rejection'
  | 'write-gate'
  | 'no-op-superseded'
  | 'persistence-failure'
  | 'baseline-established'

export type FormSaveLifecycleStageId =
  | 'submitted-document'
  | 'evaluated-wire-input'
  | 'persistence-outcome'
  | 'server-response-entity'
  | 'reconstructed-defaults'
  | 'session-baseline'
  | 'settled-live-values'
  | 'path-divergence-report'
  | 'dirty-composition'
  | 'superseded-context'
  | 'persist-superseded-mutation'
  | 'persist-window-transition'

export type FormSaveLifecycleEqualityLayer = 'raw-form' | 'domain' | 'wire-body' | 'overlay-body'

export type FormSaveLifecyclePathDivergence = {
  path: string
  baseline: unknown
  current: unknown
  equalityLayer: FormSaveLifecycleEqualityLayer
}

export type FormSaveLifecycleDirtyComposition = {
  bodyDirty: boolean
  campaignAccessDirty?: boolean
  subclassEdits?: boolean
  saveWithoutDirty?: boolean
  overlayBaselineDrift?: boolean
}

export type FormSaveLifecycleAttemptRecord = {
  attemptId: string
  startedAt: string
  contentFamily?: string
  validationIntent?: string
  outcomeChannel?: FormSaveLifecycleOutcomeChannel
  stages: Partial<Record<FormSaveLifecycleStageId, unknown>>
  dirtyComposition?: FormSaveLifecycleDirtyComposition
  errorMessage?: string
}

export const FORM_SAVE_LIFECYCLE_WINDOW_KEY = '__FORM_SAVE_LIFECYCLE__' as const
export const FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY = '__FORM_SAVE_LIFECYCLE_ENABLED__' as const
