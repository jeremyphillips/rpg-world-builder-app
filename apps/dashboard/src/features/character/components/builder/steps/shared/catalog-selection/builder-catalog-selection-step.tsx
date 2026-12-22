import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'
import { Alert, Badge, BuilderOptionDetailsSheet, Button, Heading, Text, cn } from '@rpg/ui'

import { CatalogCard, DetailOverflowMenu, EntityCard } from '@/features/content'

import type { BuilderStepResolvedProps } from '../../../../../lib/builder/builder-step-props.types'
import type { BuilderSessionGraphChangeFeedback } from '../../../../../session/builder-session.types'
import type { BuilderStepSessionMutations } from '../../../../../session/builder-step-session-mutations.types'
import { ClassSubclassExploreSupplement } from '../../class/class-subclass-explore-supplement'
import { BuilderStepFrame } from '../builder-step-frame'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>
import type {
  BuilderCatalogSelectionChildState,
  BuilderCatalogSelectionConfig,
  BuilderCatalogSelectionDetailsTarget,
  BuilderCatalogSelectionOptionModel,
} from './builder-catalog-selection.types'
import { useBuilderCatalogSelectionSurfaces } from './use-builder-catalog-selection-surfaces'

const DETAILS_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.details())
const SELECT_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.select())
const RETRY_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.retry())
const SELECTED_STATUS = formatFieldMessage(characterBuilderStepSelectionMessages.selectedBadge())
const CANCEL_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.cancelComparison())
const STALE_FEEDBACK = formatFieldMessage(
  characterBuilderStepSelectionMessages.staleOptionsChanged(),
)
const SELECTION_FALLBACK = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectionFallbackName(),
)
const SELECTION_REMOVED = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectionRemovedAnnouncement(),
)
const EXPLORE_SUBCLASSES_SECTION = formatFieldMessage(
  characterBuilderStepSelectionMessages.exploreSubclassesSectionTitle(),
)

function formatDetailsForName(name: string): string {
  return formatFieldMessage(characterBuilderStepSelectionMessages.detailsForName({ name }))
}

function formatSelectForName(name: string): string {
  return formatFieldMessage(characterBuilderStepSelectionMessages.selectForName({ name }))
}

function formatNameSelectedAnnouncement(name: string): string {
  return formatFieldMessage(
    characterBuilderStepSelectionMessages.nameSelectedAnnouncement({ name }),
  )
}

export type BuilderCatalogSelectionStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    graphChangeProposalOpen: boolean
    graphChangeFeedback?: BuilderSessionGraphChangeFeedback | null
    onDismissGraphChangeFeedback?: () => void
    onCatalogRefetch?: () => void
    config: BuilderCatalogSelectionConfig
  }

function findOption(
  options: readonly BuilderCatalogSelectionOptionModel[],
  id: string | undefined,
): BuilderCatalogSelectionOptionModel | undefined {
  if (!id) return undefined
  return options.find((entry) => entry.id === id)
}

function CatalogOptionGrid({
  options,
  committedId,
  comparison,
  onDetails,
  onSelect,
}: {
  options: readonly BuilderCatalogSelectionOptionModel[]
  committedId?: string
  comparison: boolean
  onDetails: (id: string) => void
  onSelect: (id: string) => void
}) {
  return (
    <ul
      className={cn(
        'grid list-none gap-4 p-0',
        options.length > 2 ? 'md:grid-cols-3' : 'sm:grid-cols-2',
      )}
    >
      {options.map((option) => {
        const isCurrent = comparison && committedId === option.id
        return (
          <li key={option.id}>
            <CatalogCard
              layout="stacked"
              entity={option.entity}
              leadMedia={option.leadMedia}
              detailsAction={{
                label: DETAILS_LABEL,
                ariaLabel: formatDetailsForName(String(option.entity.heading)),
                onClick: () => onDetails(option.id),
              }}
              {...(isCurrent
                ? {
                    currentStatus: {
                      kind: 'badge' as const,
                      label: SELECTED_STATUS,
                      leadingIcon: 'check' as const,
                    },
                  }
                : {
                    selectAction: {
                      label: SELECT_LABEL,
                      ariaLabel: formatSelectForName(String(option.entity.heading)),
                      onClick: () => onSelect(option.id),
                    },
                  })}
            />
          </li>
        )
      })}
    </ul>
  )
}

function CommittedEntityRow({
  option,
  changeLabel,
  removeLabel,
  removeOverflowLabel,
  showChange,
  showRemoveDirect,
  showRemoveOverflow,
  onDetails,
  onChange,
  onRemove,
}: {
  option: BuilderCatalogSelectionOptionModel
  changeLabel: string
  removeLabel: string
  removeOverflowLabel: string
  showChange: boolean
  showRemoveDirect: boolean
  showRemoveOverflow: boolean
  onDetails: () => void
  onChange: () => void
  onRemove: () => void
}) {
  const overflowActions = showRemoveOverflow
    ? [
        {
          id: 'remove',
          label: removeOverflowLabel,
          onSelect: onRemove,
        },
      ]
    : []

  const overflowMenu =
    showRemoveOverflow && overflowActions.length > 0 ? (
      <DetailOverflowMenu
        triggerLabel={formatFieldMessage(
          characterBuilderStepSelectionMessages.moreActionsFor({
            name: String(option.entity.heading),
          }),
        )}
        triggerSize="icon-xs"
        actions={overflowActions}
      />
    ) : null

  const trailing = (() => {
    if (showChange) {
      return {
        kind: 'action' as const,
        label: changeLabel,
        onClick: onChange,
        ariaLabel: `${changeLabel} for ${option.entity.heading}`,
        variant: 'outline' as const,
        utility: overflowMenu ?? undefined,
      }
    }
    if (showRemoveDirect) {
      return {
        kind: 'action' as const,
        label: removeLabel,
        onClick: onRemove,
        ariaLabel: `${removeLabel} ${option.entity.heading}`,
        variant: 'outline' as const,
      }
    }
    if (showRemoveOverflow && overflowMenu) {
      return {
        kind: 'utility' as const,
        content: overflowMenu,
      }
    }
    return undefined
  })()

  return (
    <EntityCard
      entity={{
        ...option.entity,
        media: option.leadMedia,
      }}
      density="compact"
      headingInline={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={formatDetailsForName(String(option.entity.heading))}
          onClick={onDetails}
        >
          {DETAILS_LABEL}
        </Button>
      }
      trailing={trailing}
    />
  )
}

// fallow-ignore-next-line complexity
const BACK_TO_SUBCLASSES_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.backToSubclasses(),
)
const EXPLORE_SUBCLASSES_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.exploreSubclasses(),
)

function isExploreSurface(target: BuilderCatalogSelectionDetailsTarget | null): boolean {
  return target?.surface === 'explore-subclasses' || target?.surface === 'explore-subclass-detail'
}

export function BuilderCatalogSelectionStep({
  resolution,
  validationIssues,
  graphChangeProposalOpen,
  graphChangeFeedback,
  onDismissGraphChangeFeedback,
  config,
}: BuilderCatalogSelectionStepProps) {
  const {
    stepId,
    parentCopy,
    parentOptions,
    committedParentId,
    parentComparisonSubtitle,
    child,
    subclassExplore,
    unsupportedNotice,
    parentSupplement,
  } = config

  const [parentComparing, setParentComparing] = useState(false)
  const [childComparing, setChildComparing] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [sessionStaleLatched, setSessionStaleLatched] = useState(false)
  const [announcement, setAnnouncement] = useState<string | null>(null)

  const childHeadingRef = useRef<HTMLHeadingElement>(null)
  const liveRegionId = useId()

  const { openDetails, setOpenDetails, clearSuspendedSurfaces } =
    useBuilderCatalogSelectionSurfaces(graphChangeProposalOpen)

  const draftAtProposalRef = useRef(resolution.draft)
  useEffect(() => {
    if (graphChangeProposalOpen) {
      draftAtProposalRef.current = resolution.draft
      return
    }
    if (draftAtProposalRef.current !== resolution.draft) {
      draftAtProposalRef.current = resolution.draft
      clearSuspendedSurfaces()
    }
  }, [clearSuspendedSurfaces, graphChangeProposalOpen, resolution.draft])

  useEffect(() => {
    if (graphChangeFeedback?.kind === 'reconciliation_failed') {
      // Retain stale copy after dismiss; latch in effect avoids render-phase setState.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot session latch from graph feedback
      setSessionStaleLatched(true)
      onDismissGraphChangeFeedback?.()
    }
  }, [graphChangeFeedback, onDismissGraphChangeFeedback])

  const persistedSessionStaleFeedback = sessionStaleLatched ? STALE_FEEDBACK : null

  const committedParent = findOption(parentOptions, committedParentId)
  const showParentBrowse = !committedParentId
  const showParentFocused = Boolean(committedParentId && !parentComparing)
  const showParentCompare = Boolean(committedParentId && parentComparing)

  const childRegion = child.kind === 'region' ? child : null
  const childOptions = childRegion?.options ?? []
  const committedChild = findOption(childOptions, childRegion?.committedOptionId)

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
      setOpenDetails(null)
      clearSuspendedSurfaces()
      const parentName = findOption(parentOptions, parentId)?.entity.heading ?? SELECTION_FALLBACK
      setAnnouncement(formatNameSelectedAnnouncement(String(parentName)))
    },
    [clearSuspendedSurfaces, config, handleGraphOutcome, parentOptions, setOpenDetails],
  )

  const commitChild = useCallback(
    (childId: string) => {
      const result = config.onSelectChild(childId)
      if (!handleGraphOutcome(result)) return
      setChildComparing(false)
      setOpenDetails(null)
      clearSuspendedSurfaces()
      const name = findOption(childOptions, childId)?.entity.heading ?? SELECTION_FALLBACK
      setAnnouncement(formatNameSelectedAnnouncement(String(name)))
      requestAnimationFrame(() => childHeadingRef.current?.focus())
    },
    [childOptions, clearSuspendedSurfaces, config, handleGraphOutcome, setOpenDetails],
  )

  const clearChild = useCallback(() => {
    const result = config.onClearChild()
    if (!handleGraphOutcome(result)) return
    setChildComparing(false)
    setOpenDetails(null)
    setAnnouncement(SELECTION_REMOVED)
    requestAnimationFrame(() => childHeadingRef.current?.focus())
  }, [config, handleGraphOutcome, setOpenDetails])

  const openExplore = useCallback(() => {
    if (!subclassExplore || subclassExplore.discoveryOptions.length === 0) return
    if (subclassExplore.discoveryOptions.length === 1) {
      setOpenDetails({
        surface: 'explore-subclass-detail',
        optionId: subclassExplore.discoveryOptions[0]!.id,
      })
      return
    }
    setOpenDetails({ surface: 'explore-subclasses' })
  }, [setOpenDetails, subclassExplore])

  const exploreDetailOption = useMemo(() => {
    if (!openDetails || openDetails.surface !== 'explore-subclass-detail') return undefined
    return findOption(subclassExplore?.discoveryOptions ?? [], openDetails.optionId)
  }, [openDetails, subclassExplore?.discoveryOptions])

  const activeSheet = useMemo(() => {
    if (!openDetails || isExploreSurface(openDetails)) return null
    if (openDetails.surface === 'parent') {
      return findOption(parentOptions, openDetails.optionId)?.sheet ?? null
    }
    return findOption(childOptions, openDetails.optionId)?.sheet ?? null
  }, [childOptions, openDetails, parentOptions])

  const activeSheetOptionId =
    openDetails && !isExploreSurface(openDetails) ? openDetails.optionId : undefined

  const isSheetSelected = useMemo(() => {
    if (!activeSheetOptionId || !openDetails) return false
    if (openDetails.surface === 'parent') {
      return committedParentId === activeSheetOptionId
    }
    return childRegion?.committedOptionId === activeSheetOptionId
  }, [activeSheetOptionId, childRegion?.committedOptionId, committedParentId, openDetails])

  const sheetsOpen = !graphChangeProposalOpen
  const exploreSheetOpen = sheetsOpen && openDetails != null && isExploreSurface(openDetails)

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
          subclassExplore={subclassExplore}
          onOpenExplore={openExplore}
          onEnterCompare={() => setChildComparing(true)}
          onExitCompare={() => setChildComparing(false)}
          onDetails={(id) => setOpenDetails({ surface: 'child', optionId: id })}
          onSelect={commitChild}
          onRemove={clearChild}
        />
      ) : null}

      {unsupportedNotice}

      {activeSheet ? (
        <BuilderOptionDetailsSheet
          open={sheetsOpen && activeSheetOptionId != null}
          onOpenChange={(open) => {
            if (!open) setOpenDetails(null)
          }}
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

      {subclassExplore && exploreSheetOpen ? (
        <BuilderOptionDetailsSheet
          open
          onOpenChange={(open) => {
            if (!open) setOpenDetails(null)
          }}
          title={
            openDetails?.surface === 'explore-subclass-detail' && exploreDetailOption
              ? exploreDetailOption.sheet.title
              : EXPLORE_SUBCLASSES_LABEL
          }
          eyebrow={
            openDetails?.surface === 'explore-subclass-detail'
              ? exploreDetailOption?.sheet.eyebrow
              : formatFieldMessage(characterBuilderStepSelectionMessages.subclassOptionalHeading())
          }
          descriptionHtml={exploreDetailOption?.sheet.descriptionHtml}
          metadata={exploreDetailOption?.sheet.metadata}
          sections={
            openDetails?.surface === 'explore-subclasses'
              ? [
                  {
                    title: EXPLORE_SUBCLASSES_SECTION,
                    items: subclassExplore.discoveryOptions.map((row) => ({
                      title: String(row.entity.heading),
                      body: (
                        <div className="flex flex-col gap-2">
                          {row.entity.description ? (
                            <Text variant="supporting">{row.entity.description}</Text>
                          ) : null}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={formatDetailsForName(String(row.entity.heading))}
                            onClick={() =>
                              setOpenDetails({
                                surface: 'explore-subclass-detail',
                                optionId: row.id,
                              })
                            }
                          >
                            {DETAILS_LABEL}
                          </Button>
                        </div>
                      ),
                    })),
                  },
                ]
              : exploreDetailOption?.sheet.sections
          }
          primaryActionPlacement="footer"
          primaryAction={
            openDetails?.surface === 'explore-subclass-detail' &&
            subclassExplore.discoveryOptions.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenDetails({ surface: 'explore-subclasses' })}
              >
                {BACK_TO_SUBCLASSES_LABEL}
              </Button>
            ) : undefined
          }
        />
      ) : null}
    </BuilderStepFrame>
  )
}

function ParentCompareSection({
  committedParent,
  parentComparisonSubtitle,
  parentCopy,
  parentOptions,
  committedParentId,
  onCancel,
  onDetails,
  onSelect,
}: {
  committedParent: BuilderCatalogSelectionOptionModel
  parentComparisonSubtitle?: string
  parentCopy: BuilderCatalogSelectionConfig['parentCopy']
  parentOptions: BuilderCatalogSelectionOptionModel[]
  committedParentId?: string
  onCancel: () => void
  onDetails: (id: string) => void
  onSelect: (id: string) => void
}) {
  return (
    <>
      <NeedsCompareHeader
        id="builder-parent-compare-heading"
        title={parentCopy.parentComparisonHeading}
      />
      <EntityCard
        entity={{
          heading: committedParent.entity.heading,
          description: parentComparisonSubtitle,
          media: committedParent.leadMedia,
        }}
        density="compact"
        headingInline={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={formatDetailsForName(String(committedParent.entity.heading))}
            onClick={() => onDetails(committedParent.id)}
          >
            {DETAILS_LABEL}
          </Button>
        }
        trailing={{
          kind: 'action',
          label: CANCEL_LABEL,
          onClick: onCancel,
          variant: 'outline',
        }}
      />
      <Heading variant="subsection" as="h3">
        {parentCopy.comparisonListHeading}
      </Heading>
      <CatalogOptionGrid
        options={parentOptions}
        committedId={committedParentId}
        comparison
        onDetails={onDetails}
        onSelect={onSelect}
      />
    </>
  )
}

function NeedsCompareHeader({ id, title }: { id: string; title: string }) {
  return (
    <Heading variant="subsection" as="h3" id={id}>
      {title}
    </Heading>
  )
}

function ChildRegion({
  child,
  childComparing,
  committedChild,
  childHeadingRef,
  subclassExplore,
  onOpenExplore,
  onEnterCompare,
  onExitCompare,
  onDetails,
  onSelect,
  onRemove,
}: {
  child: Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>
  childComparing: boolean
  committedChild?: BuilderCatalogSelectionOptionModel
  childHeadingRef: React.RefObject<HTMLHeadingElement | null>
  subclassExplore?: BuilderCatalogSelectionConfig['subclassExplore']
  onOpenExplore: () => void
  onEnterCompare: () => void
  onExitCompare: () => void
  onDetails: (id: string) => void
  onSelect: (id: string) => void
  onRemove: () => void
}) {
  const { copy, options, committedOptionId, invalidCommittedChild, loadFailure } = child
  const exploreSupplement =
    subclassExplore != null ? (
      <ClassSubclassExploreSupplement
        unlockLevel={subclassExplore.unlockLevel}
        onExplore={onOpenExplore}
      />
    ) : null
  const alternateCount = options.filter((row) => row.id !== committedOptionId).length
  const showInvalidRepair = invalidCommittedChild != null && !committedChild

  if (loadFailure) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <Text
          as="h3"
          id="builder-child-heading"
          ref={childHeadingRef}
          tabIndex={-1}
          variant="body"
          className="font-body-emphasis"
        >
          {copy.heading}
        </Text>
        <Alert
          variant="warning"
          title={loadFailure.message}
          actions={
            loadFailure.onRetry ? (
              <Button type="button" variant="outline" size="sm" onClick={loadFailure.onRetry}>
                {RETRY_LABEL}
              </Button>
            ) : undefined
          }
        />
        {committedChild ? (
          <CommittedEntityRow
            option={committedChild}
            changeLabel={copy.changeLabel}
            removeLabel={copy.removeLabel}
            removeOverflowLabel={copy.removeOverflowLabel}
            showChange={false}
            showRemoveDirect
            showRemoveOverflow={false}
            onDetails={() => onDetails(committedChild.id)}
            onChange={() => {}}
            onRemove={onRemove}
          />
        ) : showInvalidRepair ? (
          <InvalidCommittedChildRepair
            copy={copy}
            invalidCommittedChild={invalidCommittedChild}
            onRemove={onRemove}
          />
        ) : null}
      </section>
    )
  }

  if (options.length === 0 && !committedChild && !showInvalidRepair) {
    return exploreSupplement ? (
      <ChildSupplementSection
        supplement={exploreSupplement}
        heading={copy.heading}
        headingRef={childHeadingRef}
      />
    ) : null
  }

  if (showInvalidRepair && !committedChild && options.length === 0 && !loadFailure) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <Text
          as="h3"
          id="builder-child-heading"
          ref={childHeadingRef}
          tabIndex={-1}
          variant="body"
          className="font-body-emphasis"
        >
          {copy.heading}
        </Text>
        {exploreSupplement}
        <InvalidCommittedChildRepair
          copy={copy}
          invalidCommittedChild={invalidCommittedChild}
          onRemove={onRemove}
        />
      </section>
    )
  }

  if (committedChild && !childComparing) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <Text
          as="h3"
          id="builder-child-heading"
          ref={childHeadingRef}
          tabIndex={-1}
          variant="body"
          className="font-body-emphasis"
        >
          {copy.heading}
        </Text>
        {exploreSupplement}
        <CommittedEntityRow
          option={committedChild}
          changeLabel={copy.changeLabel}
          removeLabel={copy.removeLabel}
          removeOverflowLabel={copy.removeOverflowLabel}
          showChange={alternateCount > 0}
          showRemoveDirect={alternateCount === 0}
          showRemoveOverflow={alternateCount > 0}
          onDetails={() => onDetails(committedChild.id)}
          onChange={onEnterCompare}
          onRemove={onRemove}
        />
      </section>
    )
  }

  if (showInvalidRepair && !committedChild) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <Text
          as="h3"
          id="builder-child-heading"
          ref={childHeadingRef}
          tabIndex={-1}
          variant="body"
          className="font-body-emphasis"
        >
          {copy.heading}
        </Text>
        {exploreSupplement}
        <InvalidCommittedChildRepair
          copy={copy}
          invalidCommittedChild={invalidCommittedChild}
          onRemove={onRemove}
        />
        {options.length > 0 ? (
          <CatalogOptionGrid
            options={options}
            comparison={false}
            onDetails={onDetails}
            onSelect={onSelect}
          />
        ) : null}
      </section>
    )
  }

  if (!committedChild && options.length > 0) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <Text
          as="h3"
          id="builder-child-heading"
          ref={childHeadingRef}
          tabIndex={-1}
          variant="body"
          className="font-body-emphasis"
        >
          {copy.heading}
        </Text>
        {exploreSupplement}
        <CatalogOptionGrid
          options={options}
          comparison={false}
          onDetails={onDetails}
          onSelect={onSelect}
        />
      </section>
    )
  }

  if (childComparing && committedChild) {
    return (
      <section className="space-y-4" aria-labelledby="builder-child-compare-heading">
        <NeedsCompareHeader id="builder-child-compare-heading" title={copy.comparisonHeading} />
        <EntityCard
          entity={committedChild.entity}
          density="compact"
          headingInline={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={formatDetailsForName(String(committedChild.entity.heading))}
              onClick={() => onDetails(committedChild.id)}
            >
              {DETAILS_LABEL}
            </Button>
          }
          trailing={{
            kind: 'action',
            label: CANCEL_LABEL,
            onClick: onExitCompare,
            variant: 'outline',
          }}
        />
        <CatalogOptionGrid
          options={options}
          committedId={committedOptionId}
          comparison
          onDetails={onDetails}
          onSelect={onSelect}
        />
      </section>
    )
  }

  return exploreSupplement ? (
    <ChildSupplementSection
      supplement={exploreSupplement}
      heading={copy.heading}
      headingRef={childHeadingRef}
    />
  ) : null
}

function InvalidCommittedChildRepair({
  copy,
  invalidCommittedChild,
  onRemove,
}: {
  copy: Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>['copy']
  invalidCommittedChild: NonNullable<
    Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>['invalidCommittedChild']
  >
  onRemove: () => void
}) {
  return (
    <div className="space-y-3">
      <Alert
        variant="warning"
        title={invalidCommittedChild.title}
        description={invalidCommittedChild.description}
      />
      <Button type="button" variant="outline" onClick={onRemove}>
        {copy.removeLabel}
      </Button>
    </div>
  )
}

function ChildSupplementSection({
  supplement,
  heading,
  headingRef,
}: {
  supplement: React.ReactNode
  heading: string
  headingRef: React.RefObject<HTMLHeadingElement | null>
}) {
  return (
    <section className="space-y-3" aria-labelledby="builder-child-heading">
      <Text
        as="h3"
        id="builder-child-heading"
        ref={headingRef}
        tabIndex={-1}
        variant="body"
        className="font-body-emphasis"
      >
        {heading}
      </Text>
      {supplement}
    </section>
  )
}
