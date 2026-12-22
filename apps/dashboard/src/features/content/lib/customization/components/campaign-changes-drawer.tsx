import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ContentUsageBlocker, OverlayChangeCounts } from '@rpg/contracts'
import { Alert, Button, Card, CardContent, Text, dialogPanelActionRowClasses } from '@rpg/ui'

import { DrawerShell } from '@/components/drawer'
import { ContentFormShellResolver } from '../../forms/shells/layout/content-form-shell-resolver'
import { ContentUsageBlockedList } from '../../delete/content-usage-blocked-list'
import { formatCustomizationSummary } from '../format-customization-summary'
import {
  CUSTOMIZATION_CHANGE_SET_LOAD_ERROR,
  CUSTOMIZATION_DRAWER_CLOSE_ACTION,
  CUSTOMIZATION_DRAWER_TITLE,
  CUSTOMIZATION_POST_RESET_WARNING_ALERT,
  CUSTOMIZATION_RESET_BLOCKED_ALERT,
  CUSTOMIZATION_RESET_FOOTER_ACTION,
  CUSTOMIZATION_RESET_UNSAVED_HELPER,
} from '../customization-labels'
import type { CustomizationSection } from '../customization.types'
import { CampaignChangeEntry } from './campaign-change-entry'
import { CampaignChangesDrawerSection } from './campaign-changes-drawer-section'
import { ResetToSystemDefaultsDialog } from './reset-to-system-defaults-dialog'

export type CampaignChangesDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  entityName: string
  counts: OverlayChangeCounts
  sections: CustomizationSection[]
  /** When true, only blockers alert + close footer (post-reset warning, P2). */
  postResetBlockers?: ContentUsageBlocker[]
  resetBlockers?: ContentUsageBlocker[]
  resetBlocked?: boolean
  hasUnsavedEdits?: boolean
  isChangeSetLoading?: boolean
  isChangeSetError?: boolean
  changeSetErrorLabel?: string
  isRetryingChangeSet?: boolean
  onRetryChangeSet?: () => void
  onResetConfirm?: () => void
  resetConfirmPending?: boolean
  /** When controlled with `onResetDialogOpenChange`, parent sets this false after reset settles. */
  resetDialogOpen?: boolean
  onResetDialogOpenChange?: (open: boolean) => void
  campaignId?: string
}

function CampaignChangesSummaryCard({ counts }: { counts: OverlayChangeCounts }) {
  const summary = formatCustomizationSummary(counts)
  if (!summary) return null

  return (
    <Card density="compact">
      <CardContent>
        <Text variant="supporting">{summary}</Text>
      </CardContent>
    </Card>
  )
}

function useSectionExpansion(sectionIds: readonly string[], open: boolean) {
  const [userExpandedById, setUserExpandedById] = useState<Record<string, boolean>>({})

  const expandedById = useMemo(() => {
    if (!open) return userExpandedById
    return Object.fromEntries(sectionIds.map((id) => [id, userExpandedById[id] ?? true]))
  }, [open, sectionIds, userExpandedById])

  return {
    expandedById,
    resetSectionExpansion: () => setUserExpandedById({}),
    setSectionExpanded: (sectionId: string, expanded: boolean) => {
      setUserExpandedById((current) => ({ ...current, [sectionId]: expanded }))
    },
  }
}

export function CampaignChangesDrawer({
  open,
  onOpenChange,
  entityName,
  counts,
  sections,
  postResetBlockers,
  resetBlockers = [],
  resetBlocked = false,
  hasUnsavedEdits = false,
  isChangeSetLoading = false,
  isChangeSetError = false,
  changeSetErrorLabel,
  isRetryingChangeSet = false,
  onRetryChangeSet,
  onResetConfirm,
  resetConfirmPending = false,
  resetDialogOpen = false,
  onResetDialogOpenChange,
  campaignId,
}: CampaignChangesDrawerProps) {
  const [internalResetDialogOpen, setInternalResetDialogOpen] = useState(false)
  const resetConfirmRequestedRef = useRef(false)
  const resetDialogControlled = onResetDialogOpenChange != null
  const effectiveResetDialogOpen = resetDialogControlled
    ? (resetDialogOpen ?? false)
    : internalResetDialogOpen
  const setResetDialogOpen = resetDialogControlled
    ? onResetDialogOpenChange!
    : setInternalResetDialogOpen

  const handleResetDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        resetConfirmRequestedRef.current = false
        setResetDialogOpen(true)
        return
      }
      if (resetConfirmPending || resetConfirmRequestedRef.current) {
        return
      }
      setResetDialogOpen(false)
    },
    [resetConfirmPending, setResetDialogOpen],
  )

  useEffect(() => {
    if (!effectiveResetDialogOpen) {
      resetConfirmRequestedRef.current = false
    }
  }, [effectiveResetDialogOpen])

  const postResetWarning = (postResetBlockers?.length ?? 0) > 0
  const sectionIds = useMemo(() => sections.map((section) => section.sectionId), [sections])
  const { expandedById, resetSectionExpansion, setSectionExpanded } = useSectionExpansion(
    sectionIds,
    open,
  )
  const handleDrawerOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) resetSectionExpansion()
      onOpenChange(nextOpen)
    },
    [onOpenChange, resetSectionExpansion],
  )

  const showResetBlockedAlert = resetBlocked
  const resetDisabled = resetBlocked || hasUnsavedEdits || postResetWarning

  const tablessEntries = sections.filter((section) => section.title == null)
  const tabbedSections = sections.filter((section) => section.title != null)

  const actionButtons = postResetWarning ? (
    <DrawerShell.Close asChild>
      <Button type="button" variant="outline">
        {CUSTOMIZATION_DRAWER_CLOSE_ACTION}
      </Button>
    </DrawerShell.Close>
  ) : (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={resetDisabled}
        onClick={() => setResetDialogOpen(true)}
      >
        {CUSTOMIZATION_RESET_FOOTER_ACTION}
      </Button>
      <DrawerShell.Close asChild>
        <Button type="button" variant="outline">
          {CUSTOMIZATION_DRAWER_CLOSE_ACTION}
        </Button>
      </DrawerShell.Close>
    </>
  )

  const body = postResetWarning ? (
    <Alert variant="warning" announcement="none" title={CUSTOMIZATION_POST_RESET_WARNING_ALERT}>
      <ContentUsageBlockedList
        blockers={postResetBlockers!}
        campaignId={campaignId}
        inset="inline"
      />
    </Alert>
  ) : (
    <div className="flex flex-col gap-4">
      {showResetBlockedAlert ? (
        <Alert variant="warning" announcement="none" title={CUSTOMIZATION_RESET_BLOCKED_ALERT}>
          {resetBlockers.length > 0 ? (
            <ContentUsageBlockedList
              blockers={resetBlockers}
              campaignId={campaignId}
              inset="inline"
            />
          ) : null}
        </Alert>
      ) : null}

      <ContentFormShellResolver
        isPending={isChangeSetLoading}
        isError={isChangeSetError}
        errorLabel={changeSetErrorLabel ?? CUSTOMIZATION_CHANGE_SET_LOAD_ERROR}
        isRetrying={isRetryingChangeSet}
        onRetry={onRetryChangeSet}
      >
        <CampaignChangesSummaryCard counts={counts} />

        {tabbedSections.map((section) => (
          <CampaignChangesDrawerSection
            key={section.sectionId}
            section={section}
            expanded={expandedById[section.sectionId] ?? true}
            onExpandedChange={(next) => setSectionExpanded(section.sectionId, next)}
            collapsible={tabbedSections.length > 1}
          />
        ))}

        {tablessEntries.map((section) => (
          <div key={section.sectionId} className="flex flex-col gap-3">
            {section.entries.map((entry) => (
              <div
                key={`${entry.title}-${entry.kind}`}
                className="border-b ui-border--subtle pb-3 last:border-b-0 last:pb-0"
              >
                <CampaignChangeEntry entry={entry} />
              </div>
            ))}
          </div>
        ))}
      </ContentFormShellResolver>
    </div>
  )

  const shellProps = {
    open,
    onOpenChange: handleDrawerOpenChange,
    title: CUSTOMIZATION_DRAWER_TITLE,
    description: entityName,
  }

  return (
    <>
      {hasUnsavedEdits && !postResetWarning ? (
        <DrawerShell {...shellProps} bodyMode="composed">
          <DrawerShell.Body>{body}</DrawerShell.Body>
          <DrawerShell.Footer>
            <Text variant="caption" className="mb-2 text-muted-foreground">
              {CUSTOMIZATION_RESET_UNSAVED_HELPER}
            </Text>
            <div className={dialogPanelActionRowClasses}>{actionButtons}</div>
          </DrawerShell.Footer>
        </DrawerShell>
      ) : (
        <DrawerShell {...shellProps} bodyMode="scrolling" footer={actionButtons}>
          {body}
        </DrawerShell>
      )}

      {!postResetWarning ? (
        <ResetToSystemDefaultsDialog
          open={effectiveResetDialogOpen}
          onOpenChange={handleResetDialogOpenChange}
          name={entityName}
          confirmPending={resetConfirmPending}
          onConfirm={() => {
            resetConfirmRequestedRef.current = true
            onResetConfirm?.()
          }}
        />
      ) : null}
    </>
  )
}
