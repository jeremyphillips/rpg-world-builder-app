import type {
  BuilderGraphProposal,
  CharacterBuildContext,
  CharacterBuilderDraft,
  CharacterBuildValidationIssue,
} from '@rpg/contracts'
import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

export const BUILDER_SESSION_VALIDATION_ALERT_HEADINGS = {
  stepRequired: 'step_required',
  createFailure: 'create_failure',
} as const

export type BuilderSessionValidationAlertHeading =
  (typeof BUILDER_SESSION_VALIDATION_ALERT_HEADINGS)[keyof typeof BUILDER_SESSION_VALIDATION_ALERT_HEADINGS]

export type BuilderSessionValidationState = {
  stepIds: readonly CharacterBuilderStepId[]
  issues: readonly CharacterBuildValidationIssue[]
  alertHeading: BuilderSessionValidationAlertHeading
}

export type BuilderSessionGraphChangeFeedbackKind =
  | 'reconciliation_failed'
  | 'resolution_unavailable'

export type BuilderSessionGraphChangeFeedback = {
  kind: BuilderSessionGraphChangeFeedbackKind
}

export type BuilderSessionPhase =
  | 'scope_pending'
  | 'hydrating'
  | 'hydrate_failed'
  | 'awaiting_restore'
  | 'editing'
  | 'submitting'
  | 'submit_failed'

export type BuilderSession = {
  phase: BuilderSessionPhase
  seed: CharacterBuilderDraft | null
  proposal: BuilderGraphProposal | null
  graphChangeFeedback: BuilderSessionGraphChangeFeedback | null
  validation: BuilderSessionValidationState | null
  submitted: { scopeKey: string; draft: CharacterBuilderDraft } | null
  /** Strict-mode guard: hydration settled once per active scope key. */
  hydratedScopeKey: string | null
  /** Strict-mode guard: editing reconciliation once per scope entry. */
  editingReconciledScopeKey: string | null
  /** Tracks the seed draft committed for the active scope. */
  committedSeed: CharacterBuilderDraft | null
}

export type BuilderSessionView = {
  scopeKey: string | null
  draft: CharacterBuilderDraft | null
  hydrated: boolean
  context: CharacterBuildContext
  hasPendingRestore: boolean
}

export type BuilderSessionCommand =
  | { type: 'none' }
  | { type: 'commitDraft'; draft: CharacterBuilderDraft }
  | { type: 'clearDraft' }

export type BuilderSessionDecision = {
  session: BuilderSession
  command: BuilderSessionCommand
}

export type BuilderSessionEvent =
  | { type: 'scope_changed'; scopeKey: string | null }
  | { type: 'hydration_settled'; scopeKey: string; failed: boolean }
  | { type: 'seed'; seed: CharacterBuilderDraft }
  | { type: 'restore_continue' }
  | { type: 'restore_discard' }
  | { type: 'draft_edit'; draft: CharacterBuilderDraft }
  | { type: 'proposal'; proposal: BuilderGraphProposal | null }
  | {
      type: 'graph_change_feedback'
      feedback: BuilderSessionGraphChangeFeedback | null
    }
  | {
      type: 'validation'
      validation: BuilderSession['validation']
    }
  | { type: 'submit' }
  | { type: 'submit_success'; scopeKey: string }
  | { type: 'submit_failure' }
  | { type: 'editing_reconciled'; scopeKey: string }

export const INITIAL_BUILDER_SESSION: BuilderSession = {
  phase: 'scope_pending',
  seed: null,
  proposal: null,
  graphChangeFeedback: null,
  validation: null,
  submitted: null,
  hydratedScopeKey: null,
  editingReconciledScopeKey: null,
  committedSeed: null,
}
