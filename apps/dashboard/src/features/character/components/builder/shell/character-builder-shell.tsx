import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatCharacterBuilderDraftRestoreRejectionMessage,
  formatFieldMessage,
  indexCharacterBuildCatalog,
  resolveEffectiveBuilderSteps,
  type BuilderGraphChange,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterCampaignBlockingIssue,
  type CharacterCampaignWarning,
  type EquipmentPickerFocusIntent,
  resolveCharacterBuildAdvisoriesForDraft,
  resolutionChoiceSets,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'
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
  validationIssueStepIds,
} from '../../../lib/builder/character-builder-create-error.lib'
import { finalizeBuilderCharacter } from '../../../lib/builder/character-builder-finalize.lib'
import {
  mergeValidationVisibleStepIds,
  pruneValidationVisibleStepIds,
  removeValidationVisibleStepId,
} from '../../../lib/builder/builder-validation-visible-steps.lib'
import { runBuilderFormContinueHandler } from '../../../lib/builder/builder-form-continue-registry'
import {
  appendAttemptedStepId,
  appendTouchedStepId,
  getAdjacentBuilderStepId,
  isReviewBuilderStep,
  mergeAttemptedStepIds,
  resolveCurrentStepId,
} from '../../../lib/builder/character-builder-navigation'
import type { CharacterBuilderNavigateToStepOptions } from '../../../lib/builder/character-builder-navigation-options'
import {
  issuesForStep,
  resolveBuilderDraftValidationIssues,
  resolveStepValidationIssuesAfterDraftChange,
  validateBuilderFinalSubmit,
  validateBuilderStepSubmit,
} from '../../../lib/builder/validate-builder-step'
import { CharacterBuilderDraftRestore } from './chrome/draft-restore'
import { CharacterBuilderFormColumn } from './internal/form-column'
import { CharacterBuilderFooter } from './chrome/footer'
import {
  CharacterBuilderLevelChangeConfirmationModal,
  CharacterBuilderLevelControl,
} from './chrome/level-control'
import { summarizeBuilderLevelRemovals } from '../../../lib/builder/builder-level-control.lib'
import { CharacterBuilderPreviewRail, CharacterBuilderPreviewSheet } from './preview/preview-rail'
import { CharacterBuilderStepContent } from './internal/step-content'
import { CharacterBuilderStepRail } from './chrome/step-rail'

const characterBuilderNavScrollViewportClasses =
  'min-h-0 flex-1 overflow-y-auto scrollbar-slim pe-0 ps-0'

export type CharacterBuilderHostProps = {
  context: CharacterBuildContext
  catalog: 'loading' | 'ready' | 'failed'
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
  const defaultValidationAlertHeading = formatFieldMessage(
    characterBuilderValidationMessages.completeRequiredFields(),
  )
  const [validationAlertHeading, setValidationAlertHeading] = useState(
    defaultValidationAlertHeading,
  )
  const [campaignEligibilityError, setCampaignEligibilityError] = useState<{
    blockingIssues: CharacterCampaignBlockingIssue[]
    warnings: CharacterCampaignWarning[]
  } | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [, setAttemptedStepIds] = useState<CharacterBuilderStepId[]>([])
  const [pendingEquipmentPickerFocus, setPendingEquipmentPickerFocus] = useState<
    EquipmentPickerFocusIntent | undefined
  >()
  const [validationIssues, setValidationIssues] = useState<CharacterBuildValidationIssue[]>([])
  const [validationVisibleStepIds, setValidationVisibleStepIds] = useState<
    CharacterBuilderStepId[]
  >([])

  const builderSessionRef = useRef<ReturnType<typeof useBuilderSession> | null>(null)

  const syncValidationState = useCallback(
    (issues: CharacterBuildValidationIssue[], stepIds: CharacterBuilderStepId[]) => {
      setValidationIssues(issues)
      setValidationVisibleStepIds(stepIds)
    },
    [],
  )

  useEffect(() => {
    builderSessionRef.current?.actions.setValidation({
      stepIds: validationVisibleStepIds,
      issues: validationIssues,
    })
  }, [validationIssues, validationVisibleStepIds])

  const applyValidationToSession = useCallback(
    (
      issues: CharacterBuildValidationIssue[],
      options?: { heading?: string; stepIds?: CharacterBuilderStepId[] },
    ) => {
      const stepIds = options?.stepIds ?? validationIssueStepIds(issues)
      syncValidationState(issues, stepIds)
      if (options?.heading) {
        setValidationAlertHeading(options.heading)
      }
    },
    [syncValidationState],
  )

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
            applyValidationToSession(issues, options)
          },
          patchDraft: (patch) => {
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
  } = builderSession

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

  const resolvedChoiceSets = resolutionChoiceSets(safeResolution) ?? []

  const effectiveSteps = useMemo(
    () => resolveEffectiveBuilderSteps(context, safeDraft),
    [context, safeDraft],
  )
  const requestedStepId = resolveCurrentStepId(safeDraft.currentStepId)
  const currentStepId = effectiveSteps.some(({ id }) => id === requestedStepId)
    ? requestedStepId
    : effectiveSteps[0]!.id

  const preview = useCharacterPreview(safeResolution)

  const handleGraphChange = useCallback(
    (change: BuilderGraphChange) => {
      builderActions.applyGraphChange(change)
    },
    [builderActions],
  )

  const handleLevelGraphChange = useCallback(
    (level: number) => {
      handleGraphChange({ type: 'setLevel', level })
    },
    [handleGraphChange],
  )

  const pendingLevelFromGraphProposal = useMemo(() => {
    if (!graphProposal) return null
    const proposedLevel = graphProposal.nextDraft.class.level
    return proposedLevel === safeDraft.class.level ? null : proposedLevel
  }, [graphProposal, safeDraft.class.level])

  const graphProposalRemovalSummaries = useMemo(() => {
    if (!graphProposal) return []
    const choiceSets = resolutionChoiceSets(graphProposal.resolution) ?? []
    return summarizeBuilderLevelRemovals(graphProposal.removed, choiceSets)
  }, [graphProposal])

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

  const railIdsKey = railValidationVisibleStepIds.join('\0')
  const [lastRailIdsKey, setLastRailIdsKey] = useState(railIdsKey)
  if (railIdsKey !== lastRailIdsKey) {
    setLastRailIdsKey(railIdsKey)
    const isUnchanged =
      railValidationVisibleStepIds.length === validationVisibleStepIds.length &&
      railValidationVisibleStepIds.every(
        (stepId, index) => stepId === validationVisibleStepIds[index],
      )
    if (!isUnchanged) {
      syncValidationState(validationIssues, railValidationVisibleStepIds)
    }
  }

  const shouldSyncDraftValidationIssues = validationVisibleStepIds.includes(currentStepId)
  const draftValidationSyncKey = shouldSyncDraftValidationIssues
    ? `${currentStepId}:${JSON.stringify([context, safeDraft, safeResolution, validationVisibleStepIds])}`
    : ''
  const [lastDraftValidationSyncKey, setLastDraftValidationSyncKey] = useState('')
  if (shouldSyncDraftValidationIssues && draftValidationSyncKey !== lastDraftValidationSyncKey) {
    setLastDraftValidationSyncKey(draftValidationSyncKey)
    syncValidationState(
      resolveStepValidationIssuesAfterDraftChange(
        validationIssues,
        safeDraft,
        context,
        currentStepId,
        safeResolution,
      ),
      validationVisibleStepIds,
    )
  }

  const handleEquipmentPickerFocusConsumed = useCallback(() => {
    setPendingEquipmentPickerFocus(undefined)
  }, [])

  const applyValidationIssues = useCallback(
    (issues: CharacterBuildValidationIssue[], options?: { heading?: string }) => {
      const issueStepIds = validationIssueStepIds(issues)
      setAttemptedStepIds((previous) => mergeAttemptedStepIds(previous, issueStepIds))
      const nextStepIds = mergeValidationVisibleStepIds(validationVisibleStepIds, issueStepIds)
      syncValidationState(issues, nextStepIds)
      setValidationAlertHeading(options?.heading ?? defaultValidationAlertHeading)
    },
    [defaultValidationAlertHeading, syncValidationState, validationVisibleStepIds],
  )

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

    if (railValidationVisibleStepIds.includes(stepId)) {
      const result = validateBuilderStepSubmit(draft, context, stepId, resolution)
      syncValidationState(result.ok ? [] : result.issues, validationVisibleStepIds)
    } else {
      syncValidationState([], validationVisibleStepIds)
    }

    builderActions.applyFieldPatch({ currentStepId: stepId }, false)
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
    if (!result) return

    if (result.status === 'validation_failed') {
      setAttemptedStepIds((previous) => appendAttemptedStepId(previous, currentStepId))
      syncValidationState(
        result.issues,
        mergeValidationVisibleStepIds(validationVisibleStepIds, [currentStepId]),
      )
      setValidationAlertHeading(defaultValidationAlertHeading)
      return
    }

    syncValidationState([], removeValidationVisibleStepId(validationVisibleStepIds, currentStepId))
    setValidationAlertHeading(defaultValidationAlertHeading)
    setCreateError(null)
    setCampaignEligibilityError(null)
  }

  const handleFormContinueValidationFailed = (patch: Partial<CharacterBuilderDraft>) => {
    builderActions.applyFieldPatch({
      ...patch,
      touchedStepIds: appendTouchedStepId(draft.touchedStepIds, currentStepId),
    })
    setAttemptedStepIds((previous) => appendAttemptedStepId(previous, currentStepId))
    const result = builderActions.requestAdvance({ currentStepId, effectiveSteps, patch })
    if (!result || result.status === 'validation_failed') {
      syncValidationState(
        result?.status === 'validation_failed' ? result.issues : [],
        mergeValidationVisibleStepIds(validationVisibleStepIds, [currentStepId]),
      )
      setValidationAlertHeading(defaultValidationAlertHeading)
    }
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
    syncValidationState([], validationVisibleStepIds)
    setValidationAlertHeading(defaultValidationAlertHeading)
    setCreateError(null)
    setCampaignEligibilityError(null)

    const validation = validateBuilderFinalSubmit(draft, context, resolution)
    if (!validation.ok) {
      applyValidationIssues(validation.issues)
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
                  context={context}
                  spellsById={catalogIndex.spells}
                  draft={draft}
                  preview={preview}
                  resolution={resolution}
                  resolvedChoiceSets={resolvedChoiceSets}
                  validationIssues={stepValidationIssues}
                  validationAlertHeading={validationAlertHeading}
                  applyFieldPatch={builderActions.applyFieldPatch}
                  applyChoiceSelection={builderActions.applyChoiceSelection}
                  applyEquipmentAction={builderActions.applyEquipmentAction}
                  onGraphChange={handleGraphChange}
                  onStepComplete={attemptStepAdvance}
                  onFormContinueValidationFailed={handleFormContinueValidationFailed}
                  onNavigateToStep={navigateToStep}
                  equipmentPickerFocus={pendingEquipmentPickerFocus}
                  onEquipmentPickerFocusConsumed={handleEquipmentPickerFocusConsumed}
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
      <CharacterBuilderLevelChangeConfirmationModal
        open={graphProposal !== null}
        removalSummaries={graphProposalRemovalSummaries}
        onOpenChange={(open) => {
          if (!open) builderActions.dismissGraphProposal()
        }}
        onConfirm={() => {
          builderActions.confirmGraphProposal()
        }}
      />
    </CharacterBuildAdvisoriesProvider>
  )
}
