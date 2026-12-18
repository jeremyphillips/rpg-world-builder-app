import { useMemo, useState } from 'react'
import { useFormContext, useWatch, type FieldValues } from 'react-hook-form'
import {
  resolveDefaultResolvedContentCampaignAccess,
  getContentTypeTerm,
  type ContentCampaignAccessPatch,
  type ContentCustomizationSummary,
  type ContentTypeKey,
  type VocabularyTerm,
} from '@rpg/contracts'
import {
  ActionButton,
  ActionIcon,
  ModificationIndicator,
  PreviewRail,
  Sheet,
  useMediaMinWidth,
  VIEWPORT_MD_MIN_QUERY,
  type PreviewRailLayout,
} from '@rpg/ui'
import {
  useTabbedFormChrome,
  useTabbedFormTabValidationState,
  type FieldGroupSummary,
  type TabbedFormTab,
} from '@rpg/ui/form'
import type { ContentDisplayFallback } from '@rpg/contracts'

import { useCampaignAccessForm } from '../../campaign-access/campaign-access-form-state'
import { resolveCampaignAccessSummary } from '../../campaign-access/campaign-access-summary'
import type { AnyContentFormDef, ContentFormCtx } from '../registry/content-form-registry'
import { resolveContentPublishSchema } from '../shells/edit/content-edit-load'
import {
  CONTENT_PREVIEW_AS_PLAYER_LABEL,
  CONTENT_PREVIEW_COMPACT_LABEL,
  CONTENT_PREVIEW_SECTIONS_TITLE,
  contentPreviewAsPlayerHelper,
  contentPreviewHeaderTitle,
  contentPreviewSectionsDescription,
} from './content-form-preview-copy'
import {
  resolveContentPreviewAvailability,
  resolveContentPreviewReadinessPanel,
  resolvePreviewRailDisplayFallback,
  resolvePreviewRailOpenSection,
} from './content-preview-rail.lib'
import { ContentPreviewRailMedia } from './content-preview-rail-media'
import {
  isContentPreviewSectionExpandable,
  resolveContentPreviewSectionBodyProps,
  resolveContentPreviewSectionPresentation,
} from './content-preview-section-state'
import { contentPreviewCompactTriggerClasses } from './content-preview-rail.variants'
import { useContentPreviewUi } from './use-content-preview-ui'
import { useContentPublishReadiness } from './use-content-publish-readiness'
import type { ContentPreviewIdentity, ContentPreviewSection } from './content-form-preview.types'
import { useCanManageCampaign } from '@/features/campaign'
import { useContentCustomization, resolveCustomizationSections } from '../../customization'

export function ContentPreviewCompactTrigger() {
  const { setSheetOpen } = useContentPreviewUi()

  return (
    <ActionButton
      action="view"
      variant="outline"
      size="sm"
      className={contentPreviewCompactTriggerClasses}
      onClick={() => setSheetOpen(true)}
    >
      {CONTENT_PREVIEW_COMPACT_LABEL}
    </ActionButton>
  )
}

const PREVIEW_RAIL_SUBCLASS_TAB_ID = 'subclasses'

export type ContentPreviewRailProps = {
  def: AnyContentFormDef
  ctx: ContentFormCtx
  tabs: TabbedFormTab[]
  showDraftBadge: boolean
  campaignId?: string
  entityId?: string
  customizationSummary?: ContentCustomizationSummary
}

type PreviewRailBodyProps = ContentPreviewRailProps & {
  chrome: 'card' | 'plain'
  layout?: PreviewRailLayout
  hideHeader?: boolean
}

function ContentPreviewRailBody({
  def,
  ctx,
  tabs,
  showDraftBadge,
  chrome,
  layout = 'default',
  hideHeader = false,
  campaignId,
  entityId,
  customizationSummary,
}: PreviewRailBodyProps) {
  const { control, getValues } = useFormContext<FieldValues>()
  const values = (useWatch({ control }) ?? getValues()) as FieldValues
  const chromeCtx = useTabbedFormChrome()
  const { setPlayerOpen } = useContentPreviewUi()
  const { pendingAccess } = useCampaignAccessForm()
  const publishSchema = useMemo(() => resolveContentPublishSchema(def, ctx), [def, ctx])
  const readiness = useContentPublishReadiness({ schema: publishSchema, tabs })
  const { hasAttemptedPublish, tabStates } = useTabbedFormTabValidationState(tabs)
  const activeTabId = chromeCtx?.activeTabId ?? tabs[0]?.id ?? ''
  const [manualSection, setManualSection] = useState<{ forTabId: string; value: string } | null>(
    null,
  )
  const openSection = resolvePreviewRailOpenSection(activeTabId, manualSection)
  const preview = def.preview
  const contentTypeKey = def.routeKey as ContentTypeKey
  const term = getContentTypeTerm(contentTypeKey)
  const displayFallback = resolvePreviewRailDisplayFallback(contentTypeKey)

  const identity = useMemo(() => preview?.buildIdentity(values, ctx), [preview, values, ctx])

  const access = pendingAccess ?? resolveDefaultResolvedContentCampaignAccess(contentTypeKey)
  const accessSummary = resolveCampaignAccessSummary(access)
  const attentionCount = tabStates.filter((state) => state.count > 0).length
  const renderPlayerPreview = preview?.renderPlayerPreview
  const canManage = useCanManageCampaign(campaignId)
  const showCustomizationRail =
    canManage &&
    Boolean(def.overlayParticipantId) &&
    customizationSummary?.state === 'modified' &&
    Boolean(campaignId && entityId)
  const customizationQuery = useContentCustomization(
    def,
    showCustomizationRail ? campaignId : undefined,
    showCustomizationRail ? entityId : undefined,
  )
  const customizationSectionCounts = useMemo(() => {
    if (customizationQuery.data?.status !== 'resolved') return new Map<string, number>()
    const sections = resolveCustomizationSections(def, ctx, customizationQuery.data.changeSet)
    return new Map(sections.map((section) => [section.sectionId, section.count]))
  }, [ctx, customizationQuery.data, def])

  if (!preview || !identity) {
    return null
  }

  const renderView = (resources?: unknown) => {
    const sections = preview.buildSections(values, ctx, resources)

    return (
      <ContentPreviewRailView
        chrome={chrome}
        layout={layout}
        hideHeader={hideHeader}
        showDraftBadge={showDraftBadge}
        term={term}
        displayFallback={displayFallback}
        identity={identity}
        access={access}
        accessSummary={accessSummary}
        openSection={openSection}
        activeTabId={activeTabId}
        onOpenSectionChange={setManualSection}
        tabs={tabs}
        sections={sections}
        invalidTabIds={readiness.invalidTabIds}
        hasAttemptedPublish={hasAttemptedPublish}
        valid={readiness.valid}
        attentionCount={attentionCount}
        showPlayerPreviewAction={Boolean(renderPlayerPreview)}
        onPreviewAsPlayer={() => setPlayerOpen(true)}
        customizationSectionCounts={customizationSectionCounts}
      />
    )
  }

  const PreviewResources = preview.PreviewResources
  if (PreviewResources) {
    return <PreviewResources ctx={ctx}>{renderView}</PreviewResources>
  }

  return renderView()
}

type ContentPreviewRailViewProps = {
  chrome: 'card' | 'plain'
  layout: PreviewRailLayout
  hideHeader: boolean
  showDraftBadge: boolean
  term: VocabularyTerm
  displayFallback: ContentDisplayFallback
  identity: ContentPreviewIdentity
  access: ContentCampaignAccessPatch
  accessSummary: FieldGroupSummary
  openSection: string
  activeTabId: string
  onOpenSectionChange: (next: { forTabId: string; value: string }) => void
  tabs: TabbedFormTab[]
  sections: Record<string, ContentPreviewSection | null>
  invalidTabIds: ReadonlySet<string>
  hasAttemptedPublish: boolean
  valid: boolean
  attentionCount: number
  showPlayerPreviewAction: boolean
  onPreviewAsPlayer: () => void
  customizationSectionCounts: ReadonlyMap<string, number>
}

function ContentPreviewRailView({
  chrome,
  layout,
  hideHeader,
  showDraftBadge,
  term,
  displayFallback,
  identity,
  access,
  accessSummary,
  openSection,
  activeTabId,
  onOpenSectionChange,
  tabs,
  sections,
  invalidTabIds,
  hasAttemptedPublish,
  valid,
  attentionCount,
  showPlayerPreviewAction,
  onPreviewAsPlayer,
  customizationSectionCounts,
}: ContentPreviewRailViewProps) {
  return (
    <PreviewRail chrome={chrome} layout={layout}>
      {hideHeader ? null : (
        <PreviewRail.Header
          title={contentPreviewHeaderTitle(term)}
          badge={showDraftBadge ? <PreviewRail.DraftBadge /> : undefined}
        />
      )}
      <PreviewRail.Identity
        media={
          <ContentPreviewRailMedia
            displayImage={identity.displayImage}
            fallback={displayFallback}
          />
        }
        name={identity.name}
        status={
          <PreviewRail.AvailabilityLine
            {...resolveContentPreviewAvailability(access, accessSummary)}
          />
        }
        {...(identity.facts && identity.facts.length > 0 ? { facts: identity.facts } : {})}
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections
          title={CONTENT_PREVIEW_SECTIONS_TITLE}
          description={contentPreviewSectionsDescription(term)}
          value={openSection}
          onValueChange={(value) => onOpenSectionChange({ forTabId: activeTabId, value })}
        >
          <ContentPreviewRailSectionList
            tabs={tabs}
            sections={sections}
            invalidTabIds={invalidTabIds}
            hasAttemptedPublish={hasAttemptedPublish}
            customizationSectionCounts={customizationSectionCounts}
          />
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
      <PreviewRail.Footer>
        <PreviewRail.StatusPanel
          {...resolveContentPreviewReadinessPanel(valid, hasAttemptedPublish, attentionCount)}
        />
        {showPlayerPreviewAction ? (
          <PreviewRail.Action
            label={CONTENT_PREVIEW_AS_PLAYER_LABEL}
            helperText={contentPreviewAsPlayerHelper(term)}
            icon={<ActionIcon action="view" size="lg" />}
            onClick={onPreviewAsPlayer}
          />
        ) : null}
      </PreviewRail.Footer>
    </PreviewRail>
  )
}

function ContentPreviewRailSectionList({
  tabs,
  sections,
  invalidTabIds,
  hasAttemptedPublish,
  customizationSectionCounts,
}: {
  tabs: TabbedFormTab[]
  sections: Record<string, ContentPreviewSection | null>
  invalidTabIds: ReadonlySet<string>
  hasAttemptedPublish: boolean
  customizationSectionCounts: ReadonlyMap<string, number>
}) {
  return tabs.map((tab) => {
    const section = sections[tab.id]
    if (section == null) return null
    return (
      <PreviewRailSectionItem
        key={tab.id}
        tabId={tab.id}
        label={tab.label}
        section={section}
        sectionValid={!invalidTabIds.has(tab.id)}
        hasAttemptedPublish={hasAttemptedPublish}
        customizationCount={customizationSectionCounts.get(tab.id)}
      />
    )
  })
}

function PreviewRailSectionItem({
  tabId,
  label,
  section,
  sectionValid,
  hasAttemptedPublish,
  customizationCount,
}: {
  tabId: string
  label: string
  section: ContentPreviewSection
  sectionValid: boolean
  hasAttemptedPublish: boolean
  customizationCount?: number
}) {
  const presentation = resolveContentPreviewSectionPresentation(
    section,
    sectionValid,
    hasAttemptedPublish,
  )
  const expandable = isContentPreviewSectionExpandable(section)
  const bodyProps = resolveContentPreviewSectionBodyProps(section)

  const showCustomizationSupporting =
    tabId !== PREVIEW_RAIL_SUBCLASS_TAB_ID && customizationCount != null && customizationCount > 0

  return (
    <PreviewRail.Section
      id={tabId}
      label={label}
      marker={presentation.marker}
      status={presentation.status}
      statusTone={presentation.statusTone}
      expandable={expandable}
      supporting={
        showCustomizationSupporting ? (
          <ModificationIndicator count={customizationCount} size="sm" />
        ) : undefined
      }
    >
      {bodyProps ? <PreviewRail.SectionBody {...bodyProps} /> : null}
    </PreviewRail.Section>
  )
}

export function ContentPreviewRail(props: ContentPreviewRailProps) {
  const { sheetOpen, setSheetOpen, playerOpen, setPlayerOpen } = useContentPreviewUi()
  const isMdUp = useMediaMinWidth(VIEWPORT_MD_MIN_QUERY)
  const term = getContentTypeTerm(props.def.routeKey as ContentTypeKey)
  const title = contentPreviewHeaderTitle(term)
  const { control, getValues } = useFormContext<FieldValues>()
  const values = (useWatch({ control }) ?? getValues()) as FieldValues
  const renderPlayerPreview = props.def.preview?.renderPlayerPreview

  return (
    <>
      <ContentPreviewRailBody {...props} chrome="card" layout="fill" />
      <Sheet.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <Sheet.Content
          side={isMdUp ? 'right' : 'bottom'}
          size="lg"
          surface="surface-lift"
          closeLabel="Close preview"
        >
          <Sheet.Header
            headline={title}
            endSlot={props.showDraftBadge ? <PreviewRail.DraftBadge /> : undefined}
          />
          <Sheet.Body>
            <ContentPreviewRailBody {...props} chrome="plain" hideHeader />
          </Sheet.Body>
        </Sheet.Content>
      </Sheet.Root>
      {renderPlayerPreview
        ? renderPlayerPreview({
            values,
            ctx: props.ctx,
            open: playerOpen,
            onOpenChange: setPlayerOpen,
          })
        : null}
    </>
  )
}
