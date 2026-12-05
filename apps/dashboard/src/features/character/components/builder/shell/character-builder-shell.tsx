import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  applyBuilderFieldPatch,
  applyBuilderGraphChange,
  characterBuilderValidationMessages,
  confirmBuilderGraphProposal,
  formatCharacterBuilderDraftRestoreRejectionMessage,
  formatFieldMessage,
  isCampaignBuildContext,
  resolveCharacterLevelConstraints,
  resolveEffectiveBuilderSteps,
  type BuilderGraphChange,
  type BuilderGraphProposal,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterCampaignBlockingIssue,
  type CharacterCampaignWarning,
  type CampaignInviteUnavailableReason,
  type EquipmentPickerFocusIntent,
  resolveCharacterBuildAdvisoriesForDraft,
  resolutionChoiceSets,
} from '@rpg/contracts'
import type {
  CharacterBuildAcquisition,
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'
import { Button, ButtonLink, Heading, ScrollBoundaryRegion, Spinner, Text, Alert } from '@rpg/ui'

import { CampaignCharacterEligibilityAlert } from '@/features/campaign'
import { useCompleteCampaignOnboarding } from '@/features/campaign'

import { useCharacterBuildResolution } from '../../../hooks/use-character-build-resolution'
import { useCharacterPreview } from '../../../hooks/use-character-preview'
import { useCharacterBuildAdvisories } from '../../../hooks/use-character-build-advisories'
import { useCharacterBuildAdvisoryConfirm } from '../../../hooks/use-character-build-advisory-confirm'
import { CharacterBuildAdvisoriesProvider } from '../../build-advisories/character-build-advisories-provider'
import { useCharacterBuilderStore } from '../../../hooks/use-character-builder-store'
import { useCreateCharacter } from '../../../hooks/use-create-character'
import { useCreateNpc } from '../../../npc/hooks/use-create-npc'
import { getBuilderChromeCopyForContext } from '../../../lib/builder/builder-chrome-copy'
import { resolveFullBuilderDefaultLevel } from '../../../lib/builder/builder-default-level.lib'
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
import { patchTouchesDraftContent } from '../../../lib/draft/character-builder-draft-touch.lib'
import { isNonEmptyCharacterBuilderDraft } from '../../../lib/draft/is-non-empty-character-builder-draft'
import {
  appendAttemptedStepId,
  appendTouchedStepId,
  getAdjacentBuilderStepId,
  isReviewBuilderStep,
  mergeAttemptedStepIds,
  resolveCurrentStepId,
} from '../../../lib/builder/character-builder-navigation'
import { mergeCharacterBuilderDraft } from '../../../lib/draft/merge-character-builder-draft'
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

function resolveBuildAcquisition(context: CharacterBuildContext): CharacterBuildAcquisition {
  if (isCampaignBuildContext(context)) {
    return context.acquisition
  }

  return { kind: 'standalone' }
}

export type CharacterBuilderShellProps = {
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  /** When set, renders the exit control as a button instead of a navigation link. */
  onExitClick?: () => void
  /** Invite onboarding terminal failures that invalidate the current builder session. */
  onInviteUnavailable?: (reason: CampaignInviteUnavailableReason) => void
  /** One-shot draft seed applied after session storage hydration. */
  builderSeed?: CharacterBuilderDraft
  onBuilderSeedApplied?: () => void
}

/** Full-viewport builder chrome: step rail, step panel, live preview, footer nav. */
// fallow-ignore-next-line complexity
export function CharacterBuilderShell({
  context,
  catalogIndex,
  onExitClick,
  onInviteUnavailable,
  builderSeed,
  onBuilderSeedApplied,
}: CharacterBuilderShellProps) {
  const navigate = useNavigate()
  const chrome = getBuilderChromeCopyForContext(context)
  const { mutateAsync: createCharacterMutation, isPending: isCreatingPc } = useCreateCharacter()
  const { mutateAsync: createNpcMutation, isPending: isCreatingNpc } = useCreateNpc()
  const onboardingCampaignId =
    isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_pc_onboarding'
      ? context.acquisition.campaignId
      : undefined
  const { mutateAsync: completeCampaignOnboarding, isPending: isCompletingOnboarding } =
    useCompleteCampaignOnboarding(onboardingCampaignId)
  const isCreating = isCreatingPc || isCreatingNpc || isCompletingOnboarding
  const hasHydrated = useCharacterBuilderStore(context, (state) => state._hasHydrated)
  const hasPendingRestore = useCharacterBuilderStore(context, (state) => state.hasPendingRestore)
  const rejectedDraftRestoreReason = useCharacterBuilderStore(
    context,
    (state) => state.rejectedDraftRestoreReason,
  )
  const clearRejectedDraftRestore = useCharacterBuilderStore(
    context,
    (state) => state.clearRejectedDraftRestore,
  )
  const draft = useCharacterBuilderStore(context, (state) => state.draft)
  const patchDraft = useCharacterBuilderStore(context, (state) => state.patchDraft)
  const replaceDraft = useCharacterBuilderStore(context, (state) => state.replaceDraft)
  const clearPersistedDraft = useCharacterBuilderStore(
    context,
    (state) => state.clearPersistedDraft,
  )
  const [validationIssues, setValidationIssues] = useState<CharacterBuildValidationIssue[]>([])
  const [, setAttemptedStepIds] = useState<CharacterBuilderStepId[]>([])
  const [validationVisibleStepIds, setValidationVisibleStepIds] = useState<
    CharacterBuilderStepId[]
  >([])
  const [createError, setCreateError] = useState<string | null>(null)
  const [graphProposal, setGraphProposal] = useState<BuilderGraphProposal | null>(null)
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
  const [pendingEquipmentPickerFocus, setPendingEquipmentPickerFocus] = useState<
    EquipmentPickerFocusIntent | undefined
  >()
  const appliedBuilderSeedRef = useRef<CharacterBuilderDraft | null>(null)

  useEffect(() => {
    if (!hasHydrated || !builderSeed) return
    if (appliedBuilderSeedRef.current === builderSeed) return
    appliedBuilderSeedRef.current = builderSeed
    replaceDraft(builderSeed)
    onBuilderSeedApplied?.()
  }, [builderSeed, hasHydrated, onBuilderSeedApplied, replaceDraft])

  const resolution = useCharacterBuildResolution(draft, context)
  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []

  const effectiveSteps = useMemo(
    () => resolveEffectiveBuilderSteps(context, draft),
    [context, draft],
  )
  const requestedStepId = resolveCurrentStepId(draft.currentStepId)
  const currentStepId = effectiveSteps.some(({ id }) => id === requestedStepId)
    ? requestedStepId
    : effectiveSteps[0]!.id
  const levelConstraints = useMemo(
    () =>
      resolveCharacterLevelConstraints({
        characterKind: context.characterKind,
        rulesScope: context.rulesScope,
        characterCreationRules: context.characterCreationRules,
      }),
    [context],
  )

  useEffect(() => {
    if (levelConstraints.mode !== 'fixed' || levelConstraints.fixedLevel === undefined) {
      return
    }

    if (draft.class.level === levelConstraints.fixedLevel) {
      return
    }

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setLevel',
      level: levelConstraints.fixedLevel,
    })
    if (result.status === 'proposal') {
      setGraphProposal(result.proposal)
      return
    }
    if (result.status === 'committed' && result.draft !== draft) {
      replaceDraft(result.draft)
    }
  }, [context, draft, levelConstraints.fixedLevel, levelConstraints.mode, replaceDraft])

  useEffect(() => {
    if (!hasHydrated || hasPendingRestore) return
    if (levelConstraints.mode === 'fixed') return
    if (isNonEmptyCharacterBuilderDraft(draft)) return

    const defaultLevel = resolveFullBuilderDefaultLevel(context)
    if (draft.class.level === defaultLevel) return

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setLevel',
      level: defaultLevel,
    })
    if (result.status === 'proposal') {
      setGraphProposal(result.proposal)
      return
    }
    if (result.status === 'committed' && result.draft !== draft) {
      replaceDraft(result.draft)
    }
  }, [context, draft, hasHydrated, hasPendingRestore, levelConstraints.mode, replaceDraft])

  const preview = useCharacterPreview(resolution)

  const commitBuilderDraft = useCallback(
    (nextDraft: CharacterBuilderDraft, touchCurrentStep = true) => {
      const stepId = resolveCurrentStepId(draft.currentStepId)
      replaceDraft(
        touchCurrentStep
          ? {
              ...nextDraft,
              touchedStepIds: appendTouchedStepId(nextDraft.touchedStepIds, stepId),
            }
          : nextDraft,
      )
    },
    [draft.currentStepId, replaceDraft],
  )

  const applyDraftPatch = useCallback(
    (patch: Partial<CharacterBuilderDraft>) => {
      const shouldTouch = patchTouchesDraftContent(patch)
      let nextDraft = applyBuilderFieldPatch(draft, patch)
      if (shouldTouch) {
        const stepId = resolveCurrentStepId(draft.currentStepId)
        nextDraft = {
          ...nextDraft,
          touchedStepIds: appendTouchedStepId(nextDraft.touchedStepIds, stepId),
        }
      }
      replaceDraft(nextDraft)
    },
    [draft, replaceDraft],
  )

  const handleGraphChange = useCallback(
    (change: BuilderGraphChange) => {
      const result = applyBuilderGraphChange(draft, context, change)
      if (result.status === 'resolution_unavailable' || result.status === 'reconciliation_failed') {
        return
      }
      if (result.status === 'committed') {
        if (result.draft !== draft) {
          commitBuilderDraft(result.draft)
        }
        return
      }
      setGraphProposal(result.proposal)
    },
    [commitBuilderDraft, context, draft],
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
    return proposedLevel === draft.class.level ? null : proposedLevel
  }, [draft.class.level, graphProposal])

  const graphProposalRemovalSummaries = useMemo(() => {
    if (!graphProposal) return []
    const choiceSets = resolutionChoiceSets(graphProposal.resolution) ?? []
    return summarizeBuilderLevelRemovals(graphProposal.removed, choiceSets)
  }, [graphProposal])

  const advisories = useCharacterBuildAdvisories(draft, context)
  const { confirmAdvisories, dialog: advisoryConfirmDialog } = useCharacterBuildAdvisoryConfirm({
    characterKind: context.characterKind,
  })

  const canCreateCharacter = useMemo(
    () => validateBuilderFinalSubmit(draft, context, resolution).ok,
    [context, draft, resolution],
  )

  const draftValidationIssues = useMemo(
    () => resolveBuilderDraftValidationIssues(draft, context, resolution),
    [context, draft, resolution],
  )

  const railValidationVisibleStepIds = useMemo(
    () => pruneValidationVisibleStepIds(draft, context, validationVisibleStepIds, resolution),
    [context, draft, resolution, validationVisibleStepIds],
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
      setValidationVisibleStepIds(railValidationVisibleStepIds)
    }
  }

  const shouldSyncDraftValidationIssues = validationVisibleStepIds.includes(currentStepId)
  const draftValidationSyncKey = shouldSyncDraftValidationIssues
    ? `${currentStepId}:${JSON.stringify([context, draft, resolution, validationVisibleStepIds])}`
    : ''
  const [lastDraftValidationSyncKey, setLastDraftValidationSyncKey] = useState('')
  if (shouldSyncDraftValidationIssues && draftValidationSyncKey !== lastDraftValidationSyncKey) {
    setLastDraftValidationSyncKey(draftValidationSyncKey)
    setValidationIssues((previous) =>
      resolveStepValidationIssuesAfterDraftChange(
        previous,
        draft,
        context,
        currentStepId,
        resolution,
      ),
    )
  }

  const handleEquipmentPickerFocusConsumed = useCallback(() => {
    setPendingEquipmentPickerFocus(undefined)
  }, [])

  const applyValidationIssues = useCallback(
    (issues: CharacterBuildValidationIssue[], options?: { heading?: string }) => {
      const issueStepIds = validationIssueStepIds(issues)
      setAttemptedStepIds((previous) => mergeAttemptedStepIds(previous, issueStepIds))
      setValidationVisibleStepIds((previous) =>
        mergeValidationVisibleStepIds(previous, issueStepIds),
      )
      setValidationAlertHeading(options?.heading ?? defaultValidationAlertHeading)
      setValidationIssues(issues)
    },
    [defaultValidationAlertHeading],
  )

  if (!hasHydrated) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (hasPendingRestore) {
    return (
      <>
        <CharacterBuilderDraftRestore context={context} />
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
      setValidationIssues(result.ok ? [] : result.issues)
    } else {
      setValidationIssues([])
    }

    patchDraft({ currentStepId: stepId })
  }

  const shiftStep = (direction: 'back' | 'forward') => {
    const nextStepId = getAdjacentBuilderStepId(currentStepId, direction, effectiveSteps)
    if (!nextStepId) return
    navigateToStep(nextStepId)
  }

  const attemptStepAdvance = (patch?: Partial<CharacterBuilderDraft>) => {
    const touchedPatch = patch
      ? {
          ...patch,
          touchedStepIds: appendTouchedStepId(draft.touchedStepIds, currentStepId),
        }
      : undefined
    const nextDraft = touchedPatch ? mergeCharacterBuilderDraft(draft, touchedPatch) : draft
    if (touchedPatch) patchDraft(touchedPatch)

    const result = validateBuilderStepSubmit(nextDraft, context, currentStepId, resolution)
    if (!result.ok) {
      setAttemptedStepIds((previous) => appendAttemptedStepId(previous, currentStepId))
      setValidationVisibleStepIds((previous) =>
        mergeValidationVisibleStepIds(previous, [currentStepId]),
      )
      setValidationAlertHeading(defaultValidationAlertHeading)
      setValidationIssues(result.issues)
      return
    }

    setValidationVisibleStepIds((previous) =>
      removeValidationVisibleStepId(previous, currentStepId),
    )
    setValidationIssues([])
    setValidationAlertHeading(defaultValidationAlertHeading)
    setCreateError(null)
    setCampaignEligibilityError(null)
    shiftStep('forward')
  }

  const handleFormContinueValidationFailed = (patch: Partial<CharacterBuilderDraft>) => {
    const touchedPatch = {
      ...patch,
      touchedStepIds: appendTouchedStepId(draft.touchedStepIds, currentStepId),
    }
    patchDraft(touchedPatch)
    const nextDraft = mergeCharacterBuilderDraft(draft, touchedPatch)
    setAttemptedStepIds((previous) => appendAttemptedStepId(previous, currentStepId))
    setValidationVisibleStepIds((previous) =>
      mergeValidationVisibleStepIds(previous, [currentStepId]),
    )
    const result = validateBuilderStepSubmit(nextDraft, context, currentStepId, resolution)
    if (!result.ok) {
      setValidationAlertHeading(defaultValidationAlertHeading)
    }
    setValidationIssues(result.ok ? [] : result.issues)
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
    setValidationIssues([])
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

    try {
      const destination = await finalizeBuilderCharacter({
        acquisition: resolveBuildAcquisition(context),
        context,
        draft,
        createNpc: createNpcMutation,
        createStandalonePc: createCharacterMutation,
        completeCampaignOnboarding: async (input) => {
          const result = await completeCampaignOnboarding({ source: 'new', character: input })
          return { campaignId: result.campaignId, characterId: result.characterId }
        },
      })
      await clearPersistedDraft()
      navigate(destination)
    } catch (error) {
      applyBuilderCreateFailure(
        resolveBuilderCreateFailure(error, {
          context,
          defaultMessage: chrome.createErrorDefault,
        }),
        {
          applyValidationIssues,
          patchDraft,
          setCampaignEligibilityError,
          setCreateError,
          onInviteUnavailable,
        },
      )
    }
  }

  return (
    <CharacterBuildAdvisoriesProvider advisories={advisories} rulesetId={context.rulesetId}>
      <CharacterBuilderDraftRestore context={context} />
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
            {onExitClick ? (
              <Button type="button" variant="outline" onClick={onExitClick}>
                {chrome.exitLabel}
              </Button>
            ) : (
              <ButtonLink link={<Link to={chrome.exitHref} />} variant="outline">
                {chrome.exitLabel}
              </ButtonLink>
            )}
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
                resolvedChoiceSets={resolvedChoiceSets}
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
                  onDraftChange={applyDraftPatch}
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
              resolvedChoiceSets={resolvedChoiceSets}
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
          if (!open) setGraphProposal(null)
        }}
        onConfirm={() => {
          if (!graphProposal) return
          const confirmed = confirmBuilderGraphProposal(graphProposal, draft, context)
          if (confirmed.status === 'committed') {
            commitBuilderDraft(confirmed.draft)
          }
          setGraphProposal(null)
        }}
      />
    </CharacterBuildAdvisoriesProvider>
  )
}
