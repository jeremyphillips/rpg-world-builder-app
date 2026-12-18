import { type ReactNode } from 'react'
import type { ContentCustomizationSummary } from '@rpg/contracts'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

import { useCanManageCampaign } from '@/features/campaign'

import type { AnyContentFormDef, ContentFormCtx } from '../forms/registry/content-form-registry'
import { CampaignChangesCard } from './components/campaign-changes-card'
import { ContentCustomizationDrawerHost } from './content-customization-drawer-host'
import { useContentEditCustomizationLeaveDirty } from './use-content-edit-customization-leave-dirty'

export type ContentEditCustomizationChromeProps = {
  def: AnyContentFormDef
  campaignId: string
  entity: { id: string; name: string }
  summary: ContentCustomizationSummary
  overlayVersion: string | null
  ctx: ContentFormCtx
  drawerOpen: boolean
  onDrawerOpenChange: (open: boolean) => void
  onResetSuccess?: (entity: { id: string; name: string } & Record<string, unknown>) => void
}

export function ContentEditCustomizationNotice({
  campaignId,
  summary,
  onReviewChanges,
}: {
  campaignId: string
  summary: ContentCustomizationSummary
  onReviewChanges: () => void
}): ReactNode {
  const canManage = useCanManageCampaign(campaignId)
  if (!canManage || summary.state !== 'modified') {
    return null
  }
  return <CampaignChangesCard counts={summary.counts} onReviewChanges={onReviewChanges} />
}

export function ContentEditCustomizationDrawer({
  form,
  ...input
}: ContentEditCustomizationChromeProps & {
  form: UseFormReturn<FieldValues>
}): ReactNode {
  const canManage = useCanManageCampaign(input.campaignId)
  const hasUnsavedEdits = useContentEditCustomizationLeaveDirty(form)
  if (!canManage || input.summary.state !== 'modified') {
    return null
  }

  return (
    <ContentCustomizationDrawerHost
      {...input}
      hasUnsavedEdits={hasUnsavedEdits}
      open={input.drawerOpen}
      onOpenChange={input.onDrawerOpenChange}
    />
  )
}
