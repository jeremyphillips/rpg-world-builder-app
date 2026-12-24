import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'
import { Alert, Badge, BuilderOptionDetailsSheet, Button, Text } from '@rpg/ui'

import type { BuilderStepResolvedProps } from '../../../../../lib/builder/builder-step-props.types'
import type { BuilderSessionGraphChangeFeedback } from '../../../../../session/builder-session.types'
import type { BuilderStepSessionMutations } from '../../../../../session/builder-step-session-mutations.types'
import { BuilderStepFrame } from '../builder-step-frame'

import type { BuilderCatalogSelectionConfig } from './builder-catalog-selection.types'
import { BuilderCatalogSelectionSurfaceCoordinationProvider } from './builder-catalog-selection-surface-coordination'
import { ChildRegion } from './child-region'
import { CatalogOptionGrid } from './catalog-option-grid'
import { CommittedEntityRow } from './committed-entity-row'
import {
  findCatalogOption,
  formatNameSelectedAnnouncement,
  SELECTED_STATUS,
  SELECTION_FALLBACK,
} from './catalog-selection-copy.lib'
import { ParentCompareSection } from './parent-compare-section'
import { useBuilderCatalogSelectionSurfaces } from './use-builder-catalog-selection-surfaces'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>

const STALE_FEEDBACK = formatFieldMessage(
  characterBuilderStepSelectionMessages.staleOptionsChanged(),
)
const SELECTION_REMOVED = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectionRemovedAnnouncement(),
)

export type BuilderCatalogSelectionStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    graphChangeProposalOpen: boolean
    graphChangeFeedback?: BuilderSessionGraphChangeFeedback | null
    onDismissGraphChangeFeedback?: () => void
    onCatalogRefetch?: () => void
    config: BuilderCatalogSelectionConfig
  }

export function BuilderCatalogSelectionStep(props: BuilderCatalogSelectionStepProps) {
  const [surfaceClearNonce, setSurfaceClearNonce] = useState(0)
  const sheetsOpen = !props.graphChangeProposalOpen

  const bumpSurfaceClear = useCallback(() => {
    setSurfaceClearNonce((value) => value + 1)
  }, [])

  return (
    <BuilderCatalogSelectionSurfaceCoordinationProvider
      sheetsEnabled={sheetsOpen}
      surfaceClearNonce={surfaceClearNonce}
    >
      <BuilderCatalogSelectionStepContent {...props} bumpSurfaceClear={bumpSurfaceClear} />
    </BuilderCatalogSelectionSurfaceCoordinationProvider>
  )
}

type BuilderCatalogSelectionStepContentProps = BuilderCatalogSelectionStepProps & {
  bumpSurfaceClear: () => void
}

function BuilderCatalogSelectionStepContent({
  resolution,
  validationIssues,
  graphChangeProposalOpen,
  graphChangeFeedback,
  onDismissGraphChangeFeedback,
  config,
  bumpSurfaceClear,
}: BuilderCatalogSelectionStepContentProps) {
  const {
    stepId,
    parentCopy,
    parentOptions,
    committedParentId,
    parentComparisonSubtitle,
    child,
    unsupportedNotice,
    parentSupplement,
  } = config

  const [parentComparing, setParentComparing] = useState(false)
  const [childComparing, setChildComparing] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [sessionStaleLatched, setSessionStaleLatched] = useState(false)
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false)

  const childHeadingRef = useRef<HTMLHeadingElement>(null)
  const liveRegionId = useId()

  const { openDetails, setOpenDetails, clearSuspendedSurfaces, restoreDetailsReturnFocus } =
    useBuilderCatalogSelectionSurfaces(graphChangeProposalOpen)

  const clearAllSurfaces = useCallback(() => {
    clearSuspendedSurfaces()
    bumpSurfaceClear()
    setDetailsSheetOpen(false)
  }, [bumpSurfaceClear, clearSuspendedSurfaces])

  const draftAtProposalRef = useRef(resolution.draft)
  useEffect(() => {
    if (graphChangeProposalOpen) {
      draftAtProposalRef.current = resolution.draft
      return
    }
    if (draftAtProposalRef.current !== resolution.draft) {
      draftAtProposalRef.current = resolution.draft
      clearAllSurfaces()
    }
  }, [clearAllSurfaces, graphChangeProposalOpen, resolution.draft])

  useEffect(() => {
    if (graphChangeFeedback?.kind === 'reconciliation_failed') {
      // Retain stale copy after dismiss; latch in effect avoids render-phase setState.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot session latch from graph feedback
      setSessionStaleLatched(true)
      onDismissGraphChangeFeedback?.()
    }
  }, [graphChangeFeedback, onDismissGraphChangeFeedback])

  useEffect(() => {
    if (openDetails) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- mirror details target to sheet open state
      setDetailsSheetOpen(true)
    }
  }, [openDetails])

  const persistedSessionStaleFeedback = sessionStaleLatched ? STALE_FEEDBACK : null

  const committedParent = findCatalogOption(parentOptions, committedParentId)
  const showParentBrowse = !committedParentId
  const showParentFocused = Boolean(committedParentId && !parentComparing)
  const showParentCompare = Boolean(committedParentId && parentComparing)

  const childRegion = child.kind === 'region' ? child : null
  const childOptions = useMemo(() => childRegion?.options ?? [], [childRegion?.options])
  const committedChild = findCatalogOption(childOptions, childRegion?.committedOptionId)

  const handleGraphOutcome = useCallback((result: BuilderSessionGraphResult) => {
    if (result.kind === 'stale' || result.kind === 'reconciliation_failed') {
      setFeedback(STALE_FEEDBACK)
      return false
    }
    if (result.kind === 'resolution_unavailable') {
      setFeedback(STALE_FEEDBACK)
      return false
    }
    if (result.kind === 'proposal') {
      return false
    }
    setFeedback(null)
    setSessionStaleLatched(false)
    return result.kind === 'committed'
  }, [])

  const commitParent = useCallback(
    (parentId: string) => {
      const result = config.onSelectParent(parentId)
      if (!handleGraphOutcome(result)) return
      setParentComparing(false)
      setDetailsSheetOpen(false)
      setOpenDetails(null)
      clearAllSurfaces()
      const parentName =
        findCatalogOption(parentOptions, parentId)?.entity.heading ?? SELECTION_FALLBACK
      setAnnouncement(formatNameSelectedAnnouncement(String(parentName)))
    },
    [clearAllSurfaces, config, handleGraphOutcome, parentOptions, setOpenDetails],
  )

  const commitChild = useCallback(
    (childId: string) => {
      const result = config.onSelectChild(childId)
      if (!handleGraphOutcome(result)) return
      setChildComparing(false)
      setDetailsSheetOpen(false)
      setOpenDetails(null)
      clearAllSurfaces()
      const name = findCatalogOption(childOptions, childId)?.entity.heading ?? SELECTION_FALLBACK
      setAnnouncement(formatNameSelectedAnnouncement(String(name)))
      requestAnimationFrame(() => childHeadingRef.current?.focus())
    },
    [childOptions, clearAllSurfaces, config, handleGraphOutcome, setOpenDetails],
  )

  const clearChild = useCallback(() => {
    const result = config.onClearChild()
    if (!handleGraphOutcome(result)) return
    setChildComparing(false)
    setDetailsSheetOpen(false)
    setOpenDetails(null)
    bumpSurfaceClear()
    setAnnouncement(SELECTION_REMOVED)
    requestAnimationFrame(() => childHeadingRef.current?.focus())
  }, [bumpSurfaceClear, config, handleGraphOutcome, setOpenDetails])

  const activeSheet = useMemo(() => {
    if (!openDetails) return null
    if (openDetails.surface === 'parent') {
      return findCatalogOption(parentOptions, openDetails.optionId)?.sheet ?? null
    }
    return findCatalogOption(childOptions, openDetails.optionId)?.sheet ?? null
  }, [childOptions, openDetails, parentOptions])

  const activeSheetOptionId = openDetails?.optionId

  const isSheetSelected = useMemo(() => {
    if (!activeSheetOptionId || !openDetails) return false
    if (openDetails.surface === 'parent') {
      return committedParentId === activeSheetOptionId
    }
    return childRegion?.committedOptionId === activeSheetOptionId
  }, [activeSheetOptionId, childRegion?.committedOptionId, committedParentId, openDetails])

  const sheetsOpen = !graphChangeProposalOpen

  const handleDetailsSheetOpenChange = useCallback((open: boolean) => {
    if (open) {
      setDetailsSheetOpen(true)
      return
    }
    setDetailsSheetOpen(false)
  }, [])

  const handleDetailsSheetCloseAutoFocus = useCallback(
    (event: Event) => {
      restoreDetailsReturnFocus(event)
      setOpenDetails(null)
    },
    [restoreDetailsReturnFocus, setOpenDetails],
  )

  if (parentOptions.length === 0) {
    return (
      <BuilderStepFrame stepId={stepId} validationIssues={validationIssues}>
        <Text variant="muted">{parentCopy.emptyPoolMessage}</Text>
      </BuilderStepFrame>
    )
  }

  const parentAlternateCount = parentOptions.filter((row) => row.id !== committedParentId).length

  return (
    <BuilderStepFrame
      stepId={stepId}
      validationIssues={validationIssues}
      showStepDescription={!committedParentId}
    >
      <div className="sr-only" aria-live="polite" id={liveRegionId}>
        {announcement}
      </div>

      {(feedback ?? persistedSessionStaleFeedback) ? (
        <Alert variant="warning" title={feedback ?? persistedSessionStaleFeedback ?? ''} />
      ) : null}

      {showParentFocused && committedParent ? (
        <CommittedEntityRow
          option={committedParent}
          changeLabel={parentCopy.parentChangeLabel}
          removeLabel=""
          removeOverflowLabel=""
          showChange={parentAlternateCount > 0}
          showRemoveDirect={false}
          showRemoveOverflow={false}
          onDetails={() => setOpenDetails({ surface: 'parent', optionId: committedParent.id })}
          onChange={() => setParentComparing(true)}
          onRemove={() => {}}
        />
      ) : null}

      {committedParentId ? parentSupplement : null}

      {showParentCompare && committedParent ? (
        <section aria-labelledby="builder-parent-compare-heading" className="space-y-4">
          <ParentCompareSection
            committedParent={committedParent}
            parentComparisonSubtitle={parentComparisonSubtitle}
            parentCopy={parentCopy}
            parentOptions={parentOptions}
            committedParentId={committedParentId}
            onCancel={() => setParentComparing(false)}
            onDetails={(id) => setOpenDetails({ surface: 'parent', optionId: id })}
            onSelect={commitParent}
          />
        </section>
      ) : null}

      {showParentBrowse ? (
        <CatalogOptionGrid
          options={parentOptions}
          committedId={committedParentId}
          comparison={false}
          onDetails={(id) => setOpenDetails({ surface: 'parent', optionId: id })}
          onSelect={commitParent}
        />
      ) : null}

      {childRegion && !showParentCompare ? (
        <ChildRegion
          child={childRegion}
          childComparing={childComparing}
          committedChild={committedChild}
          childHeadingRef={childHeadingRef}
          onEnterCompare={() => setChildComparing(true)}
          onExitCompare={() => setChildComparing(false)}
          onDetails={(id) => setOpenDetails({ surface: 'child', optionId: id })}
          onSelect={commitChild}
          onRemove={clearChild}
        />
      ) : null}

      {unsupportedNotice}

      {openDetails && activeSheet ? (
        <BuilderOptionDetailsSheet
          open={sheetsOpen && detailsSheetOpen}
          onOpenChange={handleDetailsSheetOpenChange}
          onCloseAutoFocus={handleDetailsSheetCloseAutoFocus}
          heroImage={activeSheet.heroImage}
          title={activeSheet.title}
          eyebrow={activeSheet.eyebrow}
          descriptionHtml={activeSheet.descriptionHtml}
          metadata={activeSheet.metadata}
          sections={activeSheet.sections}
          primaryActionPlacement="footer"
          primaryAction={
            activeSheet.readOnly ? undefined : isSheetSelected ? (
              <Badge appearance="soft" tone="neutral">
                {SELECTED_STATUS}
              </Badge>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  if (!activeSheetOptionId || !openDetails) return
                  if (openDetails.surface === 'parent') {
                    commitParent(activeSheetOptionId)
                  } else {
                    commitChild(activeSheetOptionId)
                  }
                }}
              >
                {activeSheet.selectLabel}
              </Button>
            )
          }
        />
      ) : null}
    </BuilderStepFrame>
  )
}
