import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import {
  characterBuilderStepSelectionMessages,
  formatFieldMessage,
  resolveBuilderSubclassAvailability,
  resolvePlayableBuilderContent,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import { Badge, BuilderOptionDetailsSheet, Button, RadioCard, Text } from '@rpg/ui'

import { buildClassContentDisplayImageInput, getContentDisplayImage } from '@/features/content'

import {
  buildClassDetailsSheetContent,
  formatClassCardOption,
  resolveClassCardSummaryBadge,
} from '../../../../lib/builder/builder-option-display.lib'
import { registerBuilderStepFooterChrome } from '../../../../lib/builder/builder-step-footer-chrome.lib'
import { registerBuilderFormContinueHandler } from '../../../../lib/builder/builder-form-continue-registry'
import { resolveSubclassDisplayName } from '../../../../lib/builder/builder-subclass-option-display.lib'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { OptionCardImage } from '../../../option-card-image/option-card-image'
import { BuilderOptionSheetHeroImage } from '../shared/builder-option-sheet-hero-image'
import { BuilderStepFrame } from '../shared/builder-step-frame'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import { BuilderClassCommittedSummary } from './builder-class-committed-summary'
import { ClassSubclassSection } from './class-subclass-section'
import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import { BuilderFeatsSourceDisclosure } from '../feats/builder-feats-source-disclosure'

const SELECT_CLASS_ACTION_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectClass(),
)
const SELECTED_CLASS_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectedBadge(),
)
const USE_CLASS_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.useClass())
const USE_SUBCLASS_AND_CONTINUE_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.useSubclassAndContinue(),
)
const CONTINUE_LABEL = 'Continue'
const CANCEL_LABEL = 'Cancel'

type ClassStepChromeState = {
  detailsClassId: string | null
  detailsSubclassId: string | null
  exploreSheetOpen: boolean
  subclassAvailabilityKey: string
  pendingSubclassId: string | undefined
  isComparingSubclass: boolean
  proposalBaselineDraft: CharacterBuilderDraft | null
  completedAdvance: boolean
}

type ClassStepChromeAction =
  | { type: 'setDetailsClassId'; id: string | null }
  | { type: 'setDetailsSubclassId'; id: string | null }
  | { type: 'setExploreSheetOpen'; open: boolean }
  | { type: 'clearSuspendedSurfaces' }
  | { type: 'setPendingSubclassId'; availabilityKey: string; id: string | undefined }
  | { type: 'setIsComparingSubclass'; availabilityKey: string; value: boolean }
  | { type: 'syncProposal'; open: boolean; draft: CharacterBuilderDraft; advancePending: boolean }
  | { type: 'ackAdvance' }

const initialClassStepChromeState: ClassStepChromeState = {
  detailsClassId: null,
  detailsSubclassId: null,
  exploreSheetOpen: false,
  subclassAvailabilityKey: '',
  pendingSubclassId: undefined,
  isComparingSubclass: false,
  proposalBaselineDraft: null,
  completedAdvance: false,
}

function classStepChromeReducer(
  state: ClassStepChromeState,
  action: ClassStepChromeAction,
): ClassStepChromeState {
  switch (action.type) {
    case 'setDetailsClassId':
      return { ...state, detailsClassId: action.id }
    case 'setDetailsSubclassId':
      return { ...state, detailsSubclassId: action.id }
    case 'setExploreSheetOpen':
      return { ...state, exploreSheetOpen: action.open }
    case 'clearSuspendedSurfaces':
      return {
        ...state,
        detailsClassId: null,
        detailsSubclassId: null,
        exploreSheetOpen: false,
      }
    case 'setPendingSubclassId':
      if (state.subclassAvailabilityKey === action.availabilityKey) {
        return { ...state, pendingSubclassId: action.id }
      }
      return {
        ...state,
        subclassAvailabilityKey: action.availabilityKey,
        pendingSubclassId: action.id,
        isComparingSubclass: false,
      }
    case 'setIsComparingSubclass':
      if (state.subclassAvailabilityKey === action.availabilityKey) {
        return { ...state, isComparingSubclass: action.value }
      }
      return {
        ...state,
        subclassAvailabilityKey: action.availabilityKey,
        pendingSubclassId: undefined,
        isComparingSubclass: action.value,
      }
    case 'syncProposal': {
      if (action.open) {
        return {
          ...state,
          proposalBaselineDraft: action.draft,
          completedAdvance: false,
        }
      }
      const baseline = state.proposalBaselineDraft
      if (baseline && baseline !== action.draft) {
        return {
          ...state,
          proposalBaselineDraft: null,
          detailsClassId: null,
          detailsSubclassId: null,
          exploreSheetOpen: false,
          pendingSubclassId: undefined,
          isComparingSubclass: false,
          completedAdvance: action.advancePending,
        }
      }
      return { ...state, proposalBaselineDraft: null, completedAdvance: false }
    }
    case 'ackAdvance':
      return { ...state, completedAdvance: false }
    default:
      return state
  }
}

export type ClassStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    graphChangeProposalOpen: boolean
    onCatalogRefetch?: () => void
    onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
    onNavigateToStep?: CharacterBuilderNavigateToStep
  }

// fallow-ignore-next-line complexity
export function ClassStep({
  resolution,
  validationIssues,
  applyGraphChange,
  graphChangeProposalOpen,
  onCatalogRefetch,
  onStepComplete,
  onNavigateToStep = () => {},
}: ClassStepProps) {
  const { draft, context } = resolution
  const committedClassId = draft.class.classId

  const [pendingClassId, setPendingClassId] = useState<string | undefined>(undefined)
  const [isChangingClass, setIsChangingClass] = useState(false)
  const [chrome, dispatchChrome] = useReducer(classStepChromeReducer, initialClassStepChromeState)

  const classes = useMemo(() => resolvePlayableBuilderContent(context).classes, [context])

  const committedClass = useMemo(
    () => classes.find((entry) => entry.id === committedClassId) ?? null,
    [classes, committedClassId],
  )

  const availability = useMemo(
    () => resolveBuilderSubclassAvailability(draft, context),
    [draft, context],
  )

  const availabilityKey = useMemo(
    () =>
      [
        committedClassId ?? '',
        draft.class.level,
        draft.class.subclassId ?? '',
        availability?.selectableOptions.length ?? -1,
      ].join(':'),
    [
      availability?.selectableOptions.length,
      committedClassId,
      draft.class.level,
      draft.class.subclassId,
    ],
  )

  const pendingSubclassId =
    chrome.subclassAvailabilityKey === availabilityKey ? chrome.pendingSubclassId : undefined
  const isComparingSubclass =
    chrome.subclassAvailabilityKey === availabilityKey ? chrome.isComparingSubclass : false
  const { detailsClassId, detailsSubclassId, exploreSheetOpen } = chrome

  const setPendingSubclassId = useCallback(
    (pendingId: string | undefined) => {
      dispatchChrome({ type: 'setPendingSubclassId', availabilityKey, id: pendingId })
    },
    [availabilityKey],
  )

  const setIsComparingSubclass = useCallback(
    (comparing: boolean) => {
      dispatchChrome({ type: 'setIsComparingSubclass', availabilityKey, value: comparing })
    },
    [availabilityKey],
  )

  const setDetailsClassId = useCallback((id: string | null) => {
    dispatchChrome({ type: 'setDetailsClassId', id })
  }, [])

  const setDetailsSubclassId = useCallback((id: string | null) => {
    dispatchChrome({ type: 'setDetailsSubclassId', id })
  }, [])

  const setExploreSheetOpen = useCallback((open: boolean) => {
    dispatchChrome({ type: 'setExploreSheetOpen', open })
  }, [])

  const clearSuspendedSurfaces = useCallback(() => {
    dispatchChrome({ type: 'clearSuspendedSurfaces' })
  }, [])

  const pendingAdvanceAfterSubclassCommitRef = useRef(false)

  useEffect(() => {
    dispatchChrome({
      type: 'syncProposal',
      open: graphChangeProposalOpen,
      draft,
      advancePending: pendingAdvanceAfterSubclassCommitRef.current,
    })
    if (!graphChangeProposalOpen) {
      pendingAdvanceAfterSubclassCommitRef.current = false
    }
  }, [draft, graphChangeProposalOpen])

  useEffect(() => {
    if (!chrome.completedAdvance) return
    dispatchChrome({ type: 'ackAdvance' })
    onStepComplete()
  }, [chrome.completedAdvance, onStepComplete])

  const applyClass = useCallback(
    (classId: string) => {
      applyGraphChange({ type: 'setClass', classId: classId || undefined })
      setPendingClassId(undefined)
      setIsChangingClass(false)
      setIsComparingSubclass(false)
      setPendingSubclassId(undefined)
    },
    [applyGraphChange, setIsComparingSubclass, setPendingSubclassId],
  )

  const applySubclass = useCallback(
    (subclassId: string | undefined, options?: { advanceOnCommit?: boolean }) => {
      const result = applyGraphChange({ type: 'setSubclass', subclassId })
      if (result.kind === 'committed') {
        setPendingSubclassId(undefined)
        setIsComparingSubclass(false)
        if (options?.advanceOnCommit) {
          onStepComplete()
        }
        return
      }
      if (result.kind === 'proposal') {
        if (options?.advanceOnCommit) {
          pendingAdvanceAfterSubclassCommitRef.current = true
        }
        return
      }
    },
    [applyGraphChange, onStepComplete],
  )

  const showClassGrid = !committedClassId || isChangingClass
  const stagedClassId = showClassGrid ? (pendingClassId ?? committedClassId ?? '') : ''
  const hasPendingClass =
    Boolean(pendingClassId) && pendingClassId !== (committedClassId ?? undefined)
  const hasPendingSubclass =
    Boolean(pendingSubclassId) && pendingSubclassId !== (draft.class.subclassId ?? undefined)

  const footerMode = useMemo(() => {
    if (hasPendingClass) return 'pending-class' as const
    if (hasPendingSubclass) return 'pending-subclass-advance' as const
    if (isChangingClass) return 'change-class' as const
    return 'continue' as const
  }, [hasPendingClass, hasPendingSubclass, isChangingClass])

  const handleFooterContinue = useCallback(() => {
    if (footerMode === 'pending-class' && pendingClassId) {
      applyClass(pendingClassId)
      return
    }
    if (footerMode === 'pending-subclass-advance' && pendingSubclassId) {
      applySubclass(pendingSubclassId, { advanceOnCommit: true })
      return
    }
    onStepComplete()
  }, [applyClass, applySubclass, footerMode, onStepComplete, pendingClassId, pendingSubclassId])

  useEffect(() => {
    return registerBuilderFormContinueHandler('class', async () => {
      handleFooterContinue()
    })
  }, [handleFooterContinue])

  useEffect(() => {
    const continueLabel =
      footerMode === 'pending-class'
        ? USE_CLASS_LABEL
        : footerMode === 'pending-subclass-advance'
          ? USE_SUBCLASS_AND_CONTINUE_LABEL
          : CONTINUE_LABEL

    const secondaryAction =
      footerMode === 'change-class'
        ? {
            label: CANCEL_LABEL,
            onClick: () => {
              setIsChangingClass(false)
              setPendingClassId(undefined)
            },
          }
        : undefined

    return registerBuilderStepFooterChrome('class', {
      continueLabel,
      secondaryAction,
    })
  }, [footerMode])

  const options = useMemo(
    () =>
      classes.map((entry) => {
        const display = getContentDisplayImage(buildClassContentDisplayImageInput(entry))
        return {
          value: entry.id,
          ...formatClassCardOption(entry),
          ...(display ? { media: <OptionCardImage display={display} /> } : {}),
          summaryBadge: resolveClassCardSummaryBadge(entry, context.spellcastingProgression),
          titleMeta:
            pendingClassId === entry.id && pendingClassId !== committedClassId
              ? formatFieldMessage(characterBuilderStepSelectionMessages.pendingBadge())
              : undefined,
          onDetails: () => setDetailsClassId(entry.id),
        }
      }),
    [classes, committedClassId, context.spellcastingProgression, pendingClassId],
  )

  const detailsClass = useMemo(
    () => classes.find((entry) => entry.id === detailsClassId) ?? null,
    [classes, detailsClassId],
  )

  const detailsContent = useMemo(() => {
    if (!detailsClass) return null
    return buildClassDetailsSheetContent(
      detailsClass,
      context.catalog,
      context.spellcastingProgression,
      context.rulesScope.type === 'campaign' ? context.rulesScope.campaignId : undefined,
    )
  }, [context.catalog, context.rulesScope, context.spellcastingProgression, detailsClass])

  const isDetailsClassSelected = detailsClassId != null && committedClassId === detailsClassId

  const detailsHeroDisplay = useMemo(() => {
    if (!detailsClass) return null
    return getContentDisplayImage(buildClassContentDisplayImageInput(detailsClass))
  }, [detailsClass])

  const subclassLabel =
    committedClass && draft.class.subclassId
      ? resolveSubclassDisplayName(draft.class.subclassId, context.catalog.subclasses ?? [])
      : undefined

  const classSheetsOpen = !graphChangeProposalOpen

  if (options.length === 0) {
    return (
      <BuilderStepFrame stepId="class" validationIssues={validationIssues}>
        <Text variant="muted">No classes are available for this ruleset.</Text>
      </BuilderStepFrame>
    )
  }

  return (
    <BuilderStepFrame stepId="class" validationIssues={validationIssues}>
      {committedClass && !showClassGrid ? (
        <BuilderClassCommittedSummary
          characterClass={committedClass}
          spellcastingProgression={context.spellcastingProgression}
          subclassLabel={subclassLabel}
          onOpenDetails={() => setDetailsClassId(committedClass.id)}
          onChangeClass={() => {
            setIsChangingClass(true)
            setIsComparingSubclass(false)
            setPendingSubclassId(undefined)
            setPendingClassId(committedClassId)
          }}
        />
      ) : null}

      {committedClass ? (
        <BuilderFeatsSourceDisclosure
          resolution={resolution}
          groupId="fighting-style"
          onNavigateToStep={onNavigateToStep}
        />
      ) : null}

      {committedClass && showClassGrid ? (
        <BuilderClassCommittedSummary
          compact
          characterClass={committedClass}
          spellcastingProgression={context.spellcastingProgression}
          subclassLabel={subclassLabel}
          onOpenDetails={() => setDetailsClassId(committedClass.id)}
          onChangeClass={() => setIsChangingClass(false)}
        />
      ) : null}

      {showClassGrid ? (
        <RadioCard
          density="compact"
          columns="three"
          copyWidth="content"
          value={stagedClassId}
          onValueChange={(classId) => {
            setPendingClassId(classId || undefined)
          }}
          options={options}
          idPrefix="character-builder-class"
        />
      ) : null}

      {committedClass && !showClassGrid ? (
        <ClassSubclassSection
          draft={draft}
          context={context}
          characterClass={committedClass}
          availability={availability}
          detailsSubclassId={detailsSubclassId}
          exploreSheetOpen={exploreSheetOpen}
          isComparingSubclass={isComparingSubclass}
          pendingSubclassId={pendingSubclassId}
          sheetOpen={classSheetsOpen}
          onDetailsSubclassIdChange={setDetailsSubclassId}
          onExploreSheetOpenChange={setExploreSheetOpen}
          onComparingSubclassChange={setIsComparingSubclass}
          onPendingSubclassIdChange={setPendingSubclassId}
          onSelectSubclass={applySubclass}
          onRemoveSubclass={() => applySubclass(undefined)}
          onRetryCatalogLoad={onCatalogRefetch}
        />
      ) : null}

      {detailsContent ? (
        <BuilderOptionDetailsSheet
          open={detailsClassId != null && classSheetsOpen}
          onOpenChange={(open) => {
            if (!open) setDetailsClassId(null)
          }}
          heroImage={
            detailsHeroDisplay ? (
              <BuilderOptionSheetHeroImage display={detailsHeroDisplay} />
            ) : undefined
          }
          title={detailsContent.title}
          eyebrow={detailsContent.eyebrow}
          descriptionHtml={detailsContent.descriptionHtml}
          metadata={detailsContent.metadata}
          sections={detailsContent.sections}
          primaryAction={
            isDetailsClassSelected ? (
              <Badge appearance="soft" tone="neutral">
                {SELECTED_CLASS_LABEL}
              </Badge>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  if (!detailsClassId) return
                  applyClass(detailsClassId)
                  clearSuspendedSurfaces()
                  setDetailsClassId(null)
                }}
              >
                {SELECT_CLASS_ACTION_LABEL}
              </Button>
            )
          }
        />
      ) : null}
    </BuilderStepFrame>
  )
}
