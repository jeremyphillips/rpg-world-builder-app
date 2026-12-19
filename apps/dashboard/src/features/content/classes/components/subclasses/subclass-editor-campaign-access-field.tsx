import { useMemo, type RefObject } from 'react'

import { buildBodyCampaignAccessStagedFieldItems } from '../../../lib/campaign-access/body-campaign-access-form-fields'
import { formatCampaignAccessParticipantOptionLabel } from '../../../lib/campaign-access/campaign-access-labels'
import { useCampaignAccessParticipantRoster } from '../../../lib/campaign-access/use-campaign-access-participant-roster'
import { MasterDetailStagedAccessDialog } from '../../../components/master-detail/editor/internal/master-detail-staged-access-dialog.client'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  resolveSubclassParentCampaignAccess,
  SUBCLASS_CAMPAIGN_ACCESS_FIELD,
} from '../../lib/subclasses/subclass-campaign-access.lib'

export function SubclassStagedCampaignAccessDialog({
  dialogRef,
  campaignId,
  classId: _classId,
  subclassId,
  enableIntentRef,
  rowTitle,
  formCtx: _formCtx,
}: {
  dialogRef: RefObject<HTMLDivElement | null>
  campaignId: string
  classId: string
  subclassId: string
  enableIntentRef?: RefObject<boolean>
  rowTitle?: string
  formCtx: ContentFormCtx
}) {
  const { data: participantRoster = [] } = useCampaignAccessParticipantRoster(campaignId)
  const participantOptions = useMemo(
    () =>
      participantRoster.map((participant) => ({
        value: participant.id,
        label: formatCampaignAccessParticipantOptionLabel(
          participant.name,
          participant.playerDisplayName,
        ),
      })),
    [participantRoster],
  )

  const formItems = buildBodyCampaignAccessStagedFieldItems({
    targetType: 'subclasses',
    groupId: `subclass-md-access-${subclassId}`,
    parentAccess: resolveSubclassParentCampaignAccess(),
    participantOptions,
  })

  return (
    <MasterDetailStagedAccessDialog
      dialogRef={dialogRef}
      namePrefix={SUBCLASS_CAMPAIGN_ACCESS_FIELD}
      idPrefix={`subclass-editor-${subclassId}`}
      fieldId={subclassId}
      formItems={formItems}
      rowTitle={rowTitle}
      enableIntentRef={enableIntentRef}
    />
  )
}
