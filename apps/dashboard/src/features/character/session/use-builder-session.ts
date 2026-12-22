import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  applyEquipmentStepAction,
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  resolveEffectiveBuilderSteps,
  type BuilderGraphChange,
  type BuilderGraphProposal,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
  type CharacterBuildValidationIssue,
  type EquipmentStepActionResult,
} from '@rpg/contracts'
import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

import {
  useCharacterBuilderStorageKey,
  useCharacterBuilderStore,
  useCharacterBuilderStoreApi,
} from '../hooks/use-character-builder-store'
import { useCharacterBuildResolution } from '../hooks/use-character-build-resolution'
import { decideBuilderSession } from './decide-builder-session'
import {
  applyBuilderSessionChoiceSelection,
  applyBuilderSessionEquipmentPatch,
  applyBuilderSessionFieldPatch,
  applyBuilderSessionGraphChange,
  BUILDER_SESSION_STALE_EQUIPMENT_RESULT,
  confirmBuilderSessionGraphProposal,
  type BuilderSessionGraphResult,
} from './apply-builder-session-edit.lib'
import type {
  BuilderEquipmentActionOptions,
  BuilderEquipmentStepAction,
} from './builder-step-session-mutations.types'
import {
  BUILDER_SESSION_VALIDATION_ALERT_HEADINGS,
  INITIAL_BUILDER_SESSION,
  type BuilderSession,
  type BuilderSessionCommand,
  type BuilderSessionEvent,
  type BuilderSessionValidationAlertHeading,
  type BuilderSessionView,
} from './builder-session.types'
import {
  builderSessionValidationAfterAdvanceFailure,
  builderSessionValidationAfterAdvanceSuccess,
  builderSessionValidationForCreateAttempt,
  builderSessionValidationForCreateFailure,
  builderSessionValidationForStepNavigate,
  builderSessionValidationForSubmitBlockingIssues,
  reconcileBuilderSessionValidation,
} from './builder-session-validation.lib'
import { reconcileBuilderEditingDraft } from './reconcile-builder-editing-draft.lib'
import {
  requestBuilderStepAdvance,
  type RequestBuilderStepAdvanceInput,
  type RequestBuilderStepAdvanceResult,
} from './request-builder-step-advance.lib'

export type UseBuilderSessionOptions = {
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  seed?: CharacterBuilderDraft
  onSeedApplied?: () => void
  onSubmit: (draft: CharacterBuilderDraft) => Promise<void>
  onSubmitError: (error: unknown) => void
}

export type BuilderSessionActions = {
  continueRestoredDraft: () => void
  discardRestoredDraft: () => void
  applyFieldPatch: (patch: Partial<CharacterBuilderDraft>, touchCurrentStep?: boolean) => void
  applyGraphChange: (change: BuilderGraphChange) => BuilderSessionGraphResult
  applyChoiceSelection: (choiceSetId: string, selection: readonly string[]) => void
  applyEquipmentAction: (
    action: BuilderEquipmentStepAction,
    options?: BuilderEquipmentActionOptions,
    draftAtAction?: CharacterBuilderDraft,
  ) => EquipmentStepActionResult
  confirmGraphProposal: () => BuilderSessionGraphResult
  dismissGraphProposal: () => void
  dismissGraphChangeFeedback: () => void
  navigateToBuilderStep: (stepId: CharacterBuilderStepId) => void
  prepareCreateAttemptValidation: () => void
  reportSubmitBlockingValidationIssues: (issues: readonly CharacterBuildValidationIssue[]) => void
  reportCreateFailureValidation: (issues: readonly CharacterBuildValidationIssue[]) => void
  requestSubmit: () => void
  requestAdvance: (
    input: Pick<RequestBuilderStepAdvanceInput, 'currentStepId' | 'effectiveSteps' | 'patch'>,
  ) => RequestBuilderStepAdvanceResult | null
}

export type UseBuilderSessionResult = {
  session: BuilderSession
  phase: BuilderSession['phase']
  draft: CharacterBuilderDraft | null
  proposal: BuilderGraphProposal | null
  graphChangeFeedback: BuilderSession['graphChangeFeedback']
  resolution: CharacterBuildResolution | null
  actions: BuilderSessionActions
  validationIssues: readonly CharacterBuildValidationIssue[]
  validationVisibleStepIds: readonly CharacterBuilderStepId[]
  validationAlertHeading: BuilderSessionValidationAlertHeading
}

function applyBuilderSessionCommand(
  command: BuilderSessionCommand,
  store: ReturnType<typeof useCharacterBuilderStoreApi>,
  onSeedCommitted?: () => void,
  seed?: CharacterBuilderDraft,
): void {
  if (!store || command.type === 'none') {
    return
  }
  if (command.type === 'commitDraft') {
    store.getState().commitDraft(command.draft)
    if (seed && command.draft === seed) {
      onSeedCommitted?.()
    }
    return
  }
  void store.getState().clearDraft()
}

export function useBuilderSession({
  context,
  catalogIndex,
  seed: builderSeed,
  onSeedApplied: onBuilderSeedApplied,
  onSubmit,
  onSubmitError,
}: UseBuilderSessionOptions): UseBuilderSessionResult {
  const scopeKey = useCharacterBuilderStorageKey(context)
  const store = useCharacterBuilderStoreApi(context)
  const draft = useCharacterBuilderStore(context, (state) => state.draft)
  const hasHydrated = useCharacterBuilderStore(context, (state) => state._hasHydrated)
  const hasPendingRestore = useCharacterBuilderStore(context, (state) => state.hasPendingRestore)
  const rejectedDraftRestoreReason = useCharacterBuilderStore(
    context,
    (state) => state.rejectedDraftRestoreReason,
  )

  const [session, setSession] = useState(INITIAL_BUILDER_SESSION)
  const sessionRef = useRef(session)

  const onBuilderSeedAppliedRef = useRef(onBuilderSeedApplied)

  const view = useMemo((): BuilderSessionView => {
    return {
      scopeKey,
      draft: scopeKey ? draft : null,
      hydrated: Boolean(scopeKey && hasHydrated),
      context,
      hasPendingRestore,
    }
  }, [context, draft, hasHydrated, hasPendingRestore, scopeKey])

  const viewRef = useRef(view)

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  useEffect(() => {
    onBuilderSeedAppliedRef.current = onBuilderSeedApplied
  }, [onBuilderSeedApplied])

  useEffect(() => {
    viewRef.current = view
  }, [view])

  const runEvent = useCallback(
    (event: BuilderSessionEvent) => {
      const decision = decideBuilderSession(sessionRef.current, viewRef.current, event)
      sessionRef.current = decision.session
      setSession(decision.session)
      applyBuilderSessionCommand(
        decision.command,
        store,
        () => {
          onBuilderSeedAppliedRef.current?.()
        },
        builderSeed,
      )
      return decision
    },
    [builderSeed, store],
  )

  useEffect(() => {
    runEvent({ type: 'scope_changed', scopeKey })
  }, [runEvent, scopeKey])

  useEffect(() => {
    if (!builderSeed) return
    runEvent({ type: 'seed', seed: builderSeed })
  }, [builderSeed, runEvent])

  useEffect(() => {
    if (!scopeKey || !hasHydrated) return
    const failed = rejectedDraftRestoreReason === 'malformed'
    runEvent({ type: 'hydration_settled', scopeKey, failed })
  }, [hasHydrated, rejectedDraftRestoreReason, runEvent, scopeKey])

  const resolutionDraft = scopeKey ? draft : createEmptyCharacterBuilderDraft()
  const resolution = useCharacterBuildResolution(resolutionDraft, context)

  const runEditingReconciliation = useCallback(() => {
    if (!store || !scopeKey) return
    if (sessionRef.current.editingReconciledScopeKey === scopeKey) return
    if (sessionRef.current.phase !== 'editing') return

    const currentDraft = store.getState().draft
    const result = reconcileBuilderEditingDraft(currentDraft, context)
    if (result.kind === 'proposal') {
      runEvent({ type: 'proposal', proposal: result.proposal })
      runEvent({ type: 'editing_reconciled', scopeKey })
      return
    }
    if (result.kind === 'committed') {
      runEvent({ type: 'draft_edit', draft: result.draft })
    }
    runEvent({ type: 'editing_reconciled', scopeKey })
  }, [context, runEvent, scopeKey, store])

  useEffect(() => {
    runEditingReconciliation()
  }, [runEditingReconciliation, session.phase, scopeKey])

  useEffect(() => {
    if (!draft || !resolution) return
    if (sessionRef.current.phase !== 'editing' && sessionRef.current.phase !== 'submit_failed') {
      return
    }
    const currentValidation = sessionRef.current.validation
    if (!currentValidation) return

    const reconciled = reconcileBuilderSessionValidation(
      currentValidation,
      draft,
      context,
      resolution,
    )
    if (!reconciled) return

    runEvent({ type: 'validation', validation: reconciled })
  }, [context, draft, resolution, runEvent])

  useEffect(() => {
    if (session.phase !== 'submitting' || !session.submitted) return

    const submittedScopeKey = session.submitted.scopeKey
    const submittedDraft = session.submitted.draft
    let cancelled = false

    void (async () => {
      try {
        await onSubmit(submittedDraft)
        if (cancelled) return
        runEvent({ type: 'submit_success', scopeKey: submittedScopeKey })
      } catch (error) {
        if (cancelled) return
        runEvent({ type: 'submit_failure' })
        onSubmitError(error)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [onSubmit, onSubmitError, runEvent, session.phase, session.submitted])

  const actions = useMemo((): BuilderSessionActions => {
    return {
      continueRestoredDraft: () => {
        store?.getState().continuePreviousDraft()
        runEvent({ type: 'restore_continue' })
      },
      discardRestoredDraft: () => {
        const decision = runEvent({ type: 'restore_discard' })
        if (decision.command.type === 'none') {
          store?.getState().startOver()
        }
      },
      applyFieldPatch: (patch, touchCurrentStep = true) => {
        if (!draft) return
        const nextDraft = applyBuilderSessionFieldPatch(draft, patch, touchCurrentStep)
        if (nextDraft !== draft) {
          runEvent({ type: 'draft_edit', draft: nextDraft })
        }
      },
      applyGraphChange: (change): BuilderSessionGraphResult => {
        const currentDraft = store?.getState().draft
        if (!draft || !currentDraft) return { kind: 'unchanged' }
        const result = applyBuilderSessionGraphChange(currentDraft, context, change)
        if (result.kind === 'committed') {
          runEvent({ type: 'draft_edit', draft: result.draft })
          runEvent({ type: 'proposal', proposal: null })
          runEvent({ type: 'graph_change_feedback', feedback: null })
          return result
        }
        if (result.kind === 'proposal') {
          runEvent({ type: 'proposal', proposal: result.proposal })
          runEvent({ type: 'graph_change_feedback', feedback: null })
          return result
        }
        if (result.kind === 'reconciliation_failed') {
          runEvent({
            type: 'graph_change_feedback',
            feedback: { kind: 'reconciliation_failed' },
          })
          return result
        }
        if (result.kind === 'resolution_unavailable') {
          runEvent({
            type: 'graph_change_feedback',
            feedback: { kind: 'resolution_unavailable' },
          })
        }
        return result
      },
      applyChoiceSelection: (choiceSetId, selection) => {
        if (!draft) return
        const nextDraft = applyBuilderSessionChoiceSelection(
          draft,
          resolution,
          choiceSetId,
          selection,
        )
        if (nextDraft) {
          runEvent({ type: 'draft_edit', draft: nextDraft })
        }
      },
      applyEquipmentAction: (action, options, draftAtAction) => {
        const currentDraft = store?.getState().draft
        if (!currentDraft) {
          return BUILDER_SESSION_STALE_EQUIPMENT_RESULT
        }
        if (draftAtAction !== undefined && currentDraft !== draftAtAction) {
          return BUILDER_SESSION_STALE_EQUIPMENT_RESULT
        }
        const result = applyEquipmentStepAction({
          draft: currentDraft,
          catalogIndex,
          budget: options?.budget,
          acquisitionContext: options?.acquisitionContext,
          startingWealth: context.characterCreationRules.startingWealth,
          action,
        })
        if (result.status === 'applied') {
          const nextDraft = applyBuilderSessionEquipmentPatch(currentDraft, result.patch)
          if (nextDraft !== currentDraft) {
            runEvent({ type: 'draft_edit', draft: nextDraft })
          }
        }
        return result
      },
      confirmGraphProposal: () => {
        const proposal = sessionRef.current.proposal
        const currentDraft = store?.getState().draft
        if (!proposal || !currentDraft) return { kind: 'stale' } as const
        const result = confirmBuilderSessionGraphProposal(proposal, currentDraft, context)
        if (result.kind === 'committed') {
          runEvent({ type: 'draft_edit', draft: result.draft })
        }
        if (result.kind === 'stale')
          runEvent({ type: 'graph_change_feedback', feedback: { kind: 'reconciliation_failed' } })
        runEvent({ type: 'proposal', proposal: null })
        return result
      },
      dismissGraphProposal: () => {
        runEvent({ type: 'proposal', proposal: null })
      },
      dismissGraphChangeFeedback: () => {
        runEvent({ type: 'graph_change_feedback', feedback: null })
      },
      navigateToBuilderStep: (stepId) => {
        if (!draft || !resolution) return
        const nextValidation = builderSessionValidationForStepNavigate(
          sessionRef.current.validation,
          draft,
          context,
          stepId,
          resolution,
        )
        runEvent({ type: 'validation', validation: nextValidation })
        const nextDraft = applyBuilderSessionFieldPatch(draft, { currentStepId: stepId }, false)
        if (nextDraft !== draft) {
          runEvent({ type: 'draft_edit', draft: nextDraft })
        }
      },
      prepareCreateAttemptValidation: () => {
        runEvent({
          type: 'validation',
          validation: builderSessionValidationForCreateAttempt(sessionRef.current.validation),
        })
      },
      reportSubmitBlockingValidationIssues: (issues) => {
        runEvent({
          type: 'validation',
          validation: builderSessionValidationForSubmitBlockingIssues(
            sessionRef.current.validation,
            issues,
          ),
        })
      },
      reportCreateFailureValidation: (issues) => {
        runEvent({
          type: 'validation',
          validation: builderSessionValidationForCreateFailure(issues),
        })
      },
      requestSubmit: () => {
        runEvent({ type: 'submit' })
      },
      requestAdvance: (input) => {
        const settledDraft = store?.getState().draft
        if (!settledDraft) return null
        const settledResolution = resolveCharacterBuild(settledDraft, context)
        if (settledResolution.catalog === 'unavailable') return null
        const effectiveSteps = resolveEffectiveBuilderSteps(context, settledDraft)
        const result = requestBuilderStepAdvance({
          draft: settledDraft,
          context,
          resolution: settledResolution,
          currentStepId: input.currentStepId,
          effectiveSteps,
          patch: input.patch,
        })
        if (result.draft !== settledDraft) {
          runEvent({ type: 'draft_edit', draft: result.draft })
        }
        if (result.status === 'validation_failed') {
          runEvent({
            type: 'validation',
            validation: builderSessionValidationAfterAdvanceFailure(
              sessionRef.current.validation,
              input.currentStepId,
              result.issues,
            ),
          })
        } else {
          runEvent({
            type: 'validation',
            validation: builderSessionValidationAfterAdvanceSuccess(
              sessionRef.current.validation,
              input.currentStepId,
            ),
          })
        }
        return result
      },
    }
  }, [catalogIndex, context, draft, resolution, runEvent, store])

  const validationIssues = session.validation?.issues ?? []
  const validationVisibleStepIds = session.validation?.stepIds ?? []
  const validationAlertHeading =
    session.validation?.alertHeading ?? BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired

  const activeDraft = scopeKey && session.phase !== 'scope_pending' ? draft : null

  return {
    session,
    phase: session.phase,
    draft: activeDraft,
    proposal: session.proposal,
    graphChangeFeedback: session.graphChangeFeedback,
    resolution: scopeKey ? resolution : null,
    actions,
    validationIssues,
    validationVisibleStepIds,
    validationAlertHeading,
  }
}
