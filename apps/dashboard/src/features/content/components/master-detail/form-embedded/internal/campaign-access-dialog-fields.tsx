import { useMemo, type RefObject } from 'react'

import { buildBodyCampaignAccessStagedFieldItems } from '../../../../lib/campaign-access/body-campaign-access-form-fields'
import { formatCampaignAccessParticipantOptionLabel } from '../../../../lib/campaign-access/campaign-access-labels'
import { useCampaignAccessParticipantRoster } from '../../../../lib/campaign-access/use-campaign-access-participant-roster'
import type { FormEmbeddedMasterDetailAccessConfig } from '../../../../lib/master-detail/embedded/master-detail-access.types'
import { resolveMasterDetailInheritedRestrictionHint } from '../../../../lib/master-detail/embedded/master-detail-effective-access.lib'
import type { EmbeddedMasterDetailRow } from '../../../../lib/master-detail/embedded/build-embedded-master-detail-rows'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { MasterDetailStagedAccessDialog } from '../../editor/internal/master-detail-staged-access-dialog.client'

type MasterDetailBodyCampaignAccessDialogFieldsProps = {
  access: Extract<FormEmbeddedMasterDetailAccessConfig, { kind: 'campaignAccess' }>
  formCtx: ContentFormCtx
  fieldName: string
  idPrefix: string
  selectedRow: EmbeddedMasterDetailRow
  dialogRef: RefObject<HTMLDivElement | null>
  enableIntentRef?: RefObject<boolean>
}

export function MasterDetailBodyCampaignAccessDialogFields({
  access,
  formCtx,
  fieldName,
  idPrefix,
  selectedRow,
  dialogRef,
  enableIntentRef,
}: MasterDetailBodyCampaignAccessDialogFieldsProps) {
  const { data: participantRoster = [] } = useCampaignAccessParticipantRoster(formCtx.campaignId)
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

  const parentAccess = access.resolveParentAccess({ formCtx })
  const localAccess = selectedRow.localCampaignAccess
  const inheritedRestrictionHint =
    localAccess !== undefined
      ? resolveMasterDetailInheritedRestrictionHint(parentAccess, localAccess)
      : undefined

  const formItems = buildBodyCampaignAccessStagedFieldItems({
    targetType: 'species',
    groupId: `md-campaign-access-${selectedRow.fieldId}`,
    parentAccess,
    participantOptions,
    inheritedRestrictionHint,
  })

  const namePrefix = `${fieldName}.${selectedRow.formIndex}.${access.fieldName}`

  return (
    <MasterDetailStagedAccessDialog
      dialogRef={dialogRef}
      namePrefix={namePrefix}
      idPrefix={idPrefix}
      fieldId={selectedRow.fieldId}
      formItems={formItems}
      rowTitle={selectedRow.item.title}
      enableIntentRef={enableIntentRef}
    />
  )
}
