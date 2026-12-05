import {
  INITIAL_BUILDER_SESSION,
  type BuilderSession,
  type BuilderSessionDecision,
  type BuilderSessionEvent,
  type BuilderSessionView,
} from './builder-session.types'

function withCommand(
  session: BuilderSession,
  command: BuilderSessionDecision['command'],
): BuilderSessionDecision {
  return { session, command }
}

function canEditDraft(phase: BuilderSession['phase']): boolean {
  return phase === 'editing' || phase === 'submit_failed'
}

/** Pure session lifecycle transitions; draft edits commit only while editing or after submit failure. */
export function decideBuilderSession(
  session: BuilderSession,
  view: BuilderSessionView,
  event: BuilderSessionEvent,
): BuilderSessionDecision {
  switch (event.type) {
    case 'scope_changed': {
      if (!event.scopeKey) {
        return withCommand(INITIAL_BUILDER_SESSION, { type: 'none' })
      }
      if (session.hydratedScopeKey === event.scopeKey && session.phase !== 'scope_pending') {
        return withCommand(session, { type: 'none' })
      }
      return withCommand({ ...INITIAL_BUILDER_SESSION, phase: 'hydrating' }, { type: 'none' })
    }
    case 'hydration_settled': {
      if (view.scopeKey !== event.scopeKey) {
        return withCommand(session, { type: 'none' })
      }
      if (session.hydratedScopeKey === event.scopeKey) {
        return withCommand(session, { type: 'none' })
      }
      if (event.failed) {
        return withCommand(
          { ...session, phase: 'hydrate_failed', hydratedScopeKey: event.scopeKey },
          { type: 'none' },
        )
      }
      if (view.hasPendingRestore) {
        return withCommand(
          { ...session, phase: 'awaiting_restore', hydratedScopeKey: event.scopeKey },
          { type: 'none' },
        )
      }
      const nextSession: BuilderSession = {
        ...session,
        phase: 'editing',
        proposal: null,
        hydratedScopeKey: event.scopeKey,
        editingReconciledScopeKey: null,
      }
      if (session.seed && session.committedSeed !== session.seed) {
        return withCommand(
          { ...nextSession, committedSeed: session.seed },
          { type: 'commitDraft', draft: session.seed },
        )
      }
      return withCommand(nextSession, { type: 'none' })
    }
    case 'seed': {
      if (session.seed === event.seed) {
        return withCommand(session, { type: 'none' })
      }
      if (session.phase === 'editing' || session.phase === 'submit_failed') {
        return withCommand(session, { type: 'none' })
      }
      return withCommand({ ...session, seed: event.seed }, { type: 'none' })
    }
    case 'restore_continue': {
      if (session.phase !== 'awaiting_restore') {
        return withCommand(session, { type: 'none' })
      }
      return withCommand(
        {
          ...session,
          phase: 'editing',
          seed: null,
          proposal: null,
          editingReconciledScopeKey: null,
        },
        { type: 'none' },
      )
    }
    case 'restore_discard': {
      if (session.phase !== 'awaiting_restore') {
        return withCommand(session, { type: 'none' })
      }
      const nextSession: BuilderSession = {
        ...session,
        phase: 'editing',
        proposal: null,
        seed: null,
        editingReconciledScopeKey: null,
      }
      if (session.seed) {
        return withCommand(
          { ...nextSession, committedSeed: session.seed },
          { type: 'commitDraft', draft: session.seed },
        )
      }
      return withCommand(nextSession, { type: 'none' })
    }
    case 'draft_edit': {
      if (!canEditDraft(session.phase) || !view.draft) {
        return withCommand(session, { type: 'none' })
      }
      return withCommand(session, { type: 'commitDraft', draft: event.draft })
    }
    case 'proposal': {
      if (!canEditDraft(session.phase) && session.phase !== 'awaiting_restore') {
        return withCommand(session, { type: 'none' })
      }
      return withCommand({ ...session, proposal: event.proposal }, { type: 'none' })
    }
    case 'graph_change_feedback': {
      return withCommand({ ...session, graphChangeFeedback: event.feedback }, { type: 'none' })
    }
    case 'validation': {
      return withCommand({ ...session, validation: event.validation }, { type: 'none' })
    }
    case 'submit': {
      if (session.phase === 'submitting') {
        return withCommand(session, { type: 'none' })
      }
      if (!canEditDraft(session.phase) || !view.draft || !view.scopeKey) {
        return withCommand(session, { type: 'none' })
      }
      return withCommand(
        {
          ...session,
          phase: 'submitting',
          proposal: null,
          submitted: { scopeKey: view.scopeKey, draft: view.draft },
        },
        { type: 'none' },
      )
    }
    case 'submit_success': {
      if (!session.submitted || session.submitted.scopeKey !== event.scopeKey) {
        return withCommand(session, { type: 'none' })
      }
      if (view.scopeKey !== event.scopeKey) {
        return withCommand(
          {
            ...session,
            phase: 'editing',
            submitted: null,
            validation: null,
            proposal: null,
          },
          { type: 'none' },
        )
      }
      return withCommand(
        {
          ...session,
          phase: 'editing',
          submitted: null,
          validation: null,
          proposal: null,
        },
        { type: 'clearDraft' },
      )
    }
    case 'submit_failure': {
      if (session.phase !== 'submitting') {
        return withCommand(session, { type: 'none' })
      }
      return withCommand({ ...session, phase: 'submit_failed', submitted: null }, { type: 'none' })
    }
    case 'editing_reconciled': {
      if (view.scopeKey !== event.scopeKey) {
        return withCommand(session, { type: 'none' })
      }
      return withCommand(
        { ...session, editingReconciledScopeKey: event.scopeKey },
        { type: 'none' },
      )
    }
  }
}
