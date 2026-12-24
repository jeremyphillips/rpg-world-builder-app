import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'

import {
  createEmptyCharacterBuilderDraft,
  formatCharacterBuilderDraftRestoreRejectionMessage,
  indexCharacterBuildCatalog,
  resolveEffectiveBuilderSteps,
  resolveSurvivingBuilderStepId,
  type BuilderGraphChange,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterCampaignBlockingIssue,
  type CharacterCampaignWarning,
  type EquipmentPickerFocusIntent,
  resolveCharacterBuildAdvisoriesForDraft,
  presentBuilderGraphChangeProposal,
} from '@rpg/contracts'
import { Button, ButtonLink, Heading, ScrollBoundaryRegion, Spinner, Text, Alert } from '@rpg/ui'

import { CampaignCharacterEligibilityAlert } from '@/features/campaign'

import { useCharacterBuildResolution } from '../../../hooks/use-character-build-resolution'
import { useCharacterPreview } from '../../../hooks/use-character-preview'
import { useCharacterBuildAdvisories } from '../../../hooks/use-character-build-advisories'
import { useCharacterBuildAdvisoryConfirm } from '../../../hooks/use-character-build-advisory-confirm'
import { CharacterBuildAdvisoriesProvider } from '../../build-advisories/character-build-advisories-provider'
import { useCharacterBuilderStore } from '../../../hooks/use-character-builder-store'
import { useBuilderSession } from '../../../session/use-builder-session'
import { getBuilderChromeCopyForContext } from '../../../lib/builder/builder-chrome-copy'
import type { CharacterBuilderSubmitInput } from '../../../lib/builder/character-builder-finalize.lib'
import {
  applyBuilderCreateFailure,
  resolveBuilderCreateFailure,
} from '../../../lib/builder/character-builder-create-error.lib'
import { finalizeBuilderCharacter } from '../../../lib/builder/character-builder-finalize.lib'
import { pruneValidationVisibleStepIds } from '../../../lib/builder/builder-validation-visible-steps.lib'
import { runBuilderFormContinueHandler } from '../../../lib/builder/builder-form-continue-registry'
import {
  getBuilderStepFooterChrome,
  subscribeBuilderStepFooterChrome,
} from '../../../lib/builder/builder-step-footer-chrome.lib'
import {
  appendTouchedStepId,
  getAdjacentBuilderStepId,
  isReviewBuilderStep,
  resolveCurrentStepId,
} from '../../../lib/builder/character-builder-navigation'
import type { CharacterBuilderNavigateToStepOptions } from '../../../lib/builder/character-builder-navigation-options'
import {
  issuesForStep,
  resolveBuilderDraftValidationIssues,
  validateBuilderFinalSubmit,
} from '../../../lib/builder/validate-builder-step'
import { resolveBuilderGraphChangeFeedbackAlert } from '../../../lib/builder/resolve-builder-graph-change-feedback.lib'
import { resolveBuilderValidationAlertHeading } from '../../../lib/builder/resolve-builder-validation-alert-heading'
import { CharacterBuilderDraftRestore } from './chrome/draft-restore'
import { CharacterBuilderFormColumn } from './internal/form-column'
import { CharacterBuilderFooter } from './chrome/footer'
import { CharacterBuilderGraphChangeConfirmationModal } from './chrome/character-builder-graph-change-confirmation-modal'
import { CharacterBuilderLevelControl } from './chrome/level-control'
import { CharacterBuilderPreviewRail, CharacterBuilderPreviewSheet } from './preview/preview-rail'
import { CharacterBuilderStepContent } from './internal/step-content'
import { CharacterBuilderStepRail } from './chrome/step-rail'

const characterBuilderNavScrollViewportClasses =
  'min-h-0 flex-1 overflow-y-auto scrollbar-slim pe-0 ps-0'

export type CharacterBuilderHostProps = {
  context: CharacterBuildContext
  catalog: 'loading' | 'ready' | 'failed'
  onCatalogRefetch?: () => void
  seed?: CharacterBuilderDraft
  onSeedApplied?: () => void
  submit: (input: CharacterBuilderSubmitInput) => Promise<{ id: string }>
  onSubmitted: (id: string) => void
  onExit: () => void
}

export type CharacterBuilderShellProps = CharacterBuilderHostProps

/** Full-viewport builder chrome: step rail, step panel, live preview, footer nav. */
// fallow-ignore-next-line complexity
export function CharacterBuilderShell({
  context,
  catalog,
  onCatalogRefetch,
  seed,
  onSeedApplied,
  submit,
  onSubmitted,
  onExit,
}: CharacterBuilderShellProps) {
  const chrome = getBuilderChromeCopyForContext(context)
  const catalogIndex = useMemo(
    () => (catalog === 'ready' ? indexCharacterBuildCatalog(context.catalog) : null),
    [catalog, context],
  )
  const rejectedDraftRestoreReason = useCharacterBuilderStore(
    context,
    (state) => state.rejectedDraftRestoreReason,
  )
  const clearRejectedDraftRestore = useCharacterBuilderStore(
    context,
    (state) => state.clearRejectedDraftRestore,
  )
  const [campaignEligibilityError, setCampaignEligibilityError] = useState<{
    blockingIssues: CharacterCampaignBlockingIssue[]
    warnings: CharacterCampaignWarning[]
  } | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [pendingEquipmentPickerFocus, setPendingEquipmentPickerFocus] = useState<
    EquipmentPickerFocusIntent | undefined
  >()
  const [pendingFeatsOccurrenceKey, setPendingFeatsOccurrenceKey] = useState<string | undefined>()

  const builderSessionRef = useRef<ReturnType<typeof useBuilderSession> | null>(null)

  const builderSession = useBuilderSession({
    context,
    catalogIndex: catalogIndex ?? indexCharacterBuildCatalog(context.catalog),
    seed,
    onSeedApplied,
    onSubmit: async (submitDraft) => {
      const result = await finalizeBuilderCharacter({
        context,
        draft: submitDraft,
        submit,
      })
      onSubmitted(result.id)
    },
    onSubmitError: (error) => {
      applyBuilderCreateFailure(
        resolveBuilderCreateFailure(error, {
          context,
          defaultMessage: chrome.createErrorDefault,
        }),
        {
          applyValidationIssues: (issues, options) => {
            if (options?.useCreateFailureHeading) {
              builderSessionRef.current?.actions.reportCreateFailureValidation(issues)
              return
            }
            builderSessionRef.current?.actions.reportSubmitBlockingValidationIssues(issues)
          },
          applyFieldPatch: (patch) => {
            builderSessionRef.current?.actions.applyFieldPatch(patch, false)
          },
          setCampaignEligibilityError: setCampaignEligibilityError,
          setCreateError,
        },
      )
    },
  })

  useEffect(() => {
    builderSessionRef.current = builderSession
  }, [builderSession])

  const {
    draft,
    phase,
    proposal: graphProposal,
    resolution,
    actions: builderActions,
    graphChangeFeedback,
    validationIssues,
    validationVisibleStepIds,
    validationAlertHeading: validationAlertHeadingKind,
  } = builderSession

  const graphChangeFeedbackAlert = useMemo(
    () =>
      graphChangeFeedback ? resolveBuilderGraphChangeFeedbackAlert(graphChangeFeedback) : null,
    [graphChangeFeedback],
  )

  const validationAlertHeading = useMemo(
    () => resolveBuilderValidationAlertHeading(context, validationAlertHeadingKind),
    [context, validationAlertHeadingKind],
  )

  const isCreating = phase === 'submitting'

  const safeDraft = draft ?? createEmptyCharacterBuilderDraft()
  const fallbackResolution = useCharacterBuildResolution(safeDraft, context)
  const safeResolution = resolution ?? fallbackResolution
  const isBuilderReady =
    Boolean(draft && resolution) &&
    phase !== 'scope_pending' &&
    phase !== 'hydrating' &&
    phase !== 'hydrate_failed' &&
    phase !== 'awaiting_restore'

  const effectiveSteps = useMemo(
    () => resolveEffectiveBuilderSteps(context, safeDraft),
    [context, safeDraft],
  )
  const requestedStepId = resolveCurrentStepId(safeDraft.currentStepId)
  const currentStepId =
    resolveSurvivingBuilderStepId(requestedStepId, effectiveSteps) ?? effectiveSteps[0]!.id

  const stepFooterChrome = useSyncExternalStore(
    subscribeBuilderStepFooterChrome,
    () => getBuilderStepFooterChrome(currentStepId),
    () => undefined,
  )

  const preview = useCharacterPreview(safeResolution)

  const handleGraphChange = useCallback(
    (change: BuilderGraphChange) => builderActions.applyGraphChange(change),
    [builderActions],
  )

  const handleLevelGraphChange = useCallback(
    (level: number) => {
      handleGraphChange({ type: 'setLevel', level })
    },
    [handleGraphChange],
  )

  const pendingLevelFromGraphProposal = useMemo(() => {
    if (!graphProposal || graphProposal.change.type !== 'setLevel') return null
    const proposedLevel = graphProposal.nextDraft.class.level
    return proposedLevel === safeDraft.class.level ? null : proposedLevel
  }, [graphProposal, safeDraft.class.level])

  const graphChangePresentation = useMemo(
    () => (graphProposal ? presentBuilderGraphChangeProposal(graphProposal) : null),
    [graphProposal],
  )

  const advisories = useCharacterBuildAdvisories(safeDraft, context)
  const { confirmAdvisories, dialog: advisoryConfirmDialog } = useCharacterBuildAdvisoryConfirm({
    characterKind: context.characterKind,
  })

  const canCreateCharacter = useMemo(
    () => validateBuilderFinalSubmit(safeDraft, context, safeResolution).ok,
    [context, safeDraft, safeResolution],
  )

  const draftValidationIssues = useMemo(
    () => resolveBuilderDraftValidationIssues(safeDraft, context, safeResolution),
    [context, safeDraft, safeResolution],
  )

  const railValidationVisibleStepIds = useMemo(
    () =>
      pruneValidationVisibleStepIds(safeDraft, context, validationVisibleStepIds, safeResolution),
    [context, safeDraft, safeResolution, validationVisibleStepIds],
  )

  const handleEquipmentPickerFocusConsumed = useCallback(() => {
    setPendingEquipmentPickerFocus(undefined)
  }, [])

  const handleFeatsOccurrenceFocusConsumed = useCallback(() => {
    setPendingFeatsOccurrenceKey(undefined)
  }, [])

  if (catalog === 'loading') {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (catalog === 'failed' || !catalogIndex) {
    return (
      <Text variant="destructive" role="alert">
        Could not load character builder catalog.
      </Text>
    )
  }

  if (!isBuilderReady || !draft || !resolution) {
    return (
      <>
        {phase === 'awaiting_restore' ? (
          <CharacterBuilderDraftRestore
            context={context}
            onContinue={builderActions.continueRestoredDraft}
            onDiscard={builderActions.discardRestoredDraft}
          />
        ) : null}
        <div className="flex flex-1 items-center justify-center py-16">
          <Spinner />
        </div>
      </>
    )
  }

  const onReview = isReviewBuilderStep(currentStepId)

  const stepValidationIssues = onReview
    ? validationIssues
    : issuesForStep(validationIssues, currentStepId)

  const navigateToStep = (
    stepId: typeof currentStepId,
    options?: CharacterBuilderNavigateToStepOptions,
  ) => {
    if (options?.equipmentPickerFocus) {
      setPendingEquipmentPickerFocus(options.equipmentPickerFocus)
    }
    if (options?.featsOccurrenceKey) {
      setPendingFeatsOccurrenceKey(options.featsOccurrenceKey)
    }

    builderActions.navigateToBuilderStep(stepId)
  }

  const shiftStep = (direction: 'back' | 'forward') => {
    if (direction === 'forward') {
      attemptStepAdvance()
      return
    }
    const previousStepId = getAdjacentBuilderStepId(currentStepId, 'back', effectiveSteps)
    if (previousStepId) navigateToStep(previousStepId)
  }

  const attemptStepAdvance = (patch?: Partial<CharacterBuilderDraft>) => {
    const result = builderActions.requestAdvance({ currentStepId, effectiveSteps, patch })
    if (!result || result.status === 'validation_failed') {
      return
    }

    setCreateError(null)
    setCampaignEligibilityError(null)
  }

  const handleFormContinueValidationFailed = (patch: Partial<CharacterBuilderDraft>) => {
    builderActions.applyFieldPatch({
      ...patch,
      touchedStepIds: appendTouchedStepId(draft.touchedStepIds, currentStepId),
    })
    builderActions.requestAdvance({ currentStepId, effectiveSteps, patch })
  }

  const handleContinue = () => {
    const formHandler = runBuilderFormContinueHandler(currentStepId)
    if (formHandler) {
      void formHandler()
      return
    }

    attemptStepAdvance()
  }

  const handleCreateCharacter = async () => {
    builderActions.prepareCreateAttemptValidation()
    setCreateError(null)
    setCampaignEligibilityError(null)

    const validation = validateBuilderFinalSubmit(draft, context, resolution)
    if (!validation.ok) {
      builderActions.reportSubmitBlockingValidationIssues(validation.issues)
      return
    }

    const createAdvisories = resolveCharacterBuildAdvisoriesForDraft(draft, context)
    if (!(await confirmAdvisories(createAdvisories))) return

    builderActions.requestSubmit()
  }

  return (
    <CharacterBuildAdvisoriesProvider advisories={advisories} rulesetId={context.rulesetId}>
      {advisoryConfirmDialog}

      {rejectedDraftRestoreReason ? (
        <Alert
          variant="warning"
          title="Saved draft could not be restored"
          description={formatCharacterBuilderDraftRestoreRejectionMessage(
            rejectedDraftRestoreReason,
          )}
          actions={
            <Button type="button" variant="ghost" size="sm" onClick={clearRejectedDraftRestore}>
              Dismiss
            </Button>
          }
          className="mb-4"
        />
      ) : null}

      {graphChangeFeedbackAlert &&
      graphChangeFeedback?.kind !== 'reconciliation_failed' &&
      currentStepId !== 'class' &&
      currentStepId !== 'species' ? (
        <Alert
          variant="destructive"
          title={graphChangeFeedbackAlert.title}
          description={graphChangeFeedbackAlert.description}
          actions={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={builderActions.dismissGraphChangeFeedback}
            >
              Dismiss
            </Button>
          }
          className="mb-4"
        />
      ) : null}

      <div className="dash-character-builder">
        <header className="dash-character-builder__header">
          <div className="dash-character-builder__title-row">
            <Heading variant="page" as="h1" className="shrink-0">
              {chrome.pageHeading}
            </Heading>
            <CharacterBuilderLevelControl
              context={context}
              draft={draft}
              pendingLevel={pendingLevelFromGraphProposal}
              onLevelGraphChange={handleLevelGraphChange}
            />
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {chrome.importHref && chrome.importLabel ? (
              <ButtonLink link={<Link to={chrome.importHref} />} variant="outline">
                {chrome.importLabel}
              </ButtonLink>
            ) : null}
            <Button type="button" variant="outline" onClick={onExit}>
              {chrome.exitLabel}
            </Button>
          </div>
        </header>

        <div className="dash-character-builder__body">
          <div className="dash-character-builder__nav">
            <ScrollBoundaryRegion viewportClassName={characterBuilderNavScrollViewportClasses}>
              <CharacterBuilderStepRail
                draft={draft}
                currentStepId={currentStepId}
                context={context}
                catalogIndex={catalogIndex}
                resolution={resolution}
                draftValidationIssues={draftValidationIssues}
                validationVisibleStepIds={railValidationVisibleStepIds}
                onStepSelect={navigateToStep}
              />
            </ScrollBoundaryRegion>
          </div>
          <CharacterBuilderFormColumn
            compactPreview={
              <CharacterBuilderPreviewSheet
                draft={draft}
                context={context}
                catalogIndex={catalogIndex}
                preview={preview}
                resolution={safeResolution}
                currentStepId={currentStepId}
                canCreateCharacter={canCreateCharacter}
                validationVisibleStepIds={railValidationVisibleStepIds}
                validationIssues={validationIssues}
              />
            }
            scrollContent={
              <>
                {isReviewBuilderStep(currentStepId) && campaignEligibilityError ? (
                  <CampaignCharacterEligibilityAlert
                    blockingIssues={campaignEligibilityError.blockingIssues}
                    warnings={campaignEligibilityError.warnings}
                    heading={chrome.reviewValidationHeading}
                  />
                ) : null}

                {isReviewBuilderStep(currentStepId) && createError ? (
                  <Text variant="destructive" role="alert">
                    {createError}
                  </Text>
                ) : null}

                <CharacterBuilderStepContent
                  stepId={currentStepId}
                  resolution={resolution}
                  validationIssues={stepValidationIssues}
                  validationAlertHeading={validationAlertHeading}
                  graphChangeProposalOpen={graphProposal !== null}
                  graphChangeFeedback={graphChangeFeedback}
                  onDismissGraphChangeFeedback={builderActions.dismissGraphChangeFeedback}
                  onCatalogRefetch={onCatalogRefetch}
                  applyFieldPatch={builderActions.applyFieldPatch}
                  applyChoiceSelection={builderActions.applyChoiceSelection}
                  applyGraphChange={handleGraphChange}
                  applyEquipmentAction={builderActions.applyEquipmentAction}
                  onStepComplete={attemptStepAdvance}
                  onFormContinueValidationFailed={handleFormContinueValidationFailed}
                  onNavigateToStep={navigateToStep}
                  equipmentPickerFocus={pendingEquipmentPickerFocus}
                  onEquipmentPickerFocusConsumed={handleEquipmentPickerFocusConsumed}
                  featsOccurrenceKey={pendingFeatsOccurrenceKey}
                  onFeatsOccurrenceFocusConsumed={handleFeatsOccurrenceFocusConsumed}
                />
              </>
            }
            footer={
              <CharacterBuilderFooter
                currentStepId={currentStepId}
                steps={effectiveSteps}
                canCreateCharacter={canCreateCharacter}
                isCreating={isCreating}
                createLabel={chrome.createLabel}
                creatingLabel={chrome.creatingLabel}
                reviewFooterHint={chrome.reviewFooterHint}
                continueLabel={stepFooterChrome?.continueLabel}
                continueDisabled={stepFooterChrome?.continueDisabled}
                secondaryAction={stepFooterChrome?.secondaryAction}
                onBack={() => shiftStep('back')}
                onContinue={handleContinue}
                onCreateCharacter={() => {
                  void handleCreateCharacter()
                }}
              />
            }
          />
          <div className="dash-character-builder__preview">
            <CharacterBuilderPreviewRail
              draft={draft}
              context={context}
              catalogIndex={catalogIndex}
              preview={preview}
              resolution={safeResolution}
              currentStepId={currentStepId}
              canCreateCharacter={canCreateCharacter}
              validationVisibleStepIds={railValidationVisibleStepIds}
              validationIssues={validationIssues}
            />
          </div>
        </div>
      </div>
      <CharacterBuilderGraphChangeConfirmationModal
        open={graphProposal !== null}
        presentation={graphChangePresentation}
        onOpenChange={(open) => {
          if (!open) builderActions.dismissGraphProposal()
        }}
        onConfirm={() => {
          const initiatingStepId = graphProposal
            ? resolveCurrentStepId(graphProposal.baseDraft.currentStepId)
            : null
          const result = builderActions.confirmGraphProposal()
          if (
            (result.kind === 'stale' || result.kind === 'reconciliation_failed') &&
            initiatingStepId &&
            currentStepId !== initiatingStepId
          ) {
            builderActions.navigateToBuilderStep(initiatingStepId)
          }
        }}
      />
    </CharacterBuildAdvisoriesProvider>
  )
}
