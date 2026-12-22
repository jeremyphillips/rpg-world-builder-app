import { emptyOverlayChangeCounts, type ContentCustomizationSummary } from '@rpg/contracts'
import type { AnyContentFormDef, ContentFormCtx } from '../forms/registry/content-form-registry'
import { CampaignChangesDrawer } from './components/campaign-changes-drawer'
import { useContentCustomizationSurface } from './use-content-customization-surface'

export type ContentCustomizationDrawerHostProps = {
  def: Pick<
    AnyContentFormDef,
    | 'routeKey'
    | 'queryKey'
    | 'invalidateQueryKeys'
    | 'buildFields'
    | 'buildTabs'
    | 'nameField'
    | 'customization'
  >
  campaignId: string
  entity: { id: string; name: string }
  summary: ContentCustomizationSummary
  overlayVersion: string | null
  ctx: ContentFormCtx
  open: boolean
  onOpenChange: (open: boolean) => void
  hasUnsavedEdits?: boolean
  onResetSuccess?: (entity: { id: string; name: string } & Record<string, unknown>) => void
}

export function ContentCustomizationDrawerHost({
  open,
  onOpenChange,
  onResetSuccess,
  ...input
}: ContentCustomizationDrawerHostProps) {
  const closeDrawer = () => onOpenChange(false)
  const surface = useContentCustomizationSurface({
    ...input,
    drawerOpen: open,
    hasUnsavedEdits: input.hasUnsavedEdits,
    onDrawerClose: closeDrawer,
    onResetSuccess,
  })
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) surface.prepareDrawerOpen()
    if (!nextOpen) surface.prepareDrawerOpen()
    onOpenChange(nextOpen)
  }

  if (!surface.showSurface) return null

  return (
    <CampaignChangesDrawer
      open={open}
      onOpenChange={handleOpenChange}
      entityName={input.entity.name}
      counts={surface.counts ?? emptyOverlayChangeCounts()}
      sections={surface.sections}
      postResetBlockers={surface.postResetBlockers}
      resetBlockers={surface.effectiveResetBlockers}
      resetBlocked={surface.resetBlocked}
      hasUnsavedEdits={surface.hasUnsavedEdits}
      isChangeSetLoading={surface.isChangeSetLoading}
      isChangeSetError={surface.isChangeSetError}
      isRetryingChangeSet={surface.isRetryingChangeSet}
      onRetryChangeSet={surface.onRetryChangeSet}
      onResetConfirm={surface.onResetConfirm}
      resetConfirmPending={surface.resetConfirmPending}
      resetDialogOpen={surface.resetDialogOpen}
      onResetDialogOpenChange={surface.onResetDialogOpenChange}
      campaignId={input.campaignId}
    />
  )
}
