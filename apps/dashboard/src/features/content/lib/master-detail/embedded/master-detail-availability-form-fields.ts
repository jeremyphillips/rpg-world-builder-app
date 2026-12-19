import { buildCampaignAvailabilityFields } from '@/lib/campaign-availability/campaign-availability-form-fields'

import { resolveBodyRowAvailabilitySummaryFromForm } from '../../campaign-access/body-row-availability-form.lib'

/** Availability-only dialog fields for form-embedded master-detail rows. */
export function buildMasterDetailAvailabilityFormFields(fieldId: string) {
  return buildCampaignAvailabilityFields({
    groupId: `md-availability-${fieldId}`,
    pending: false,
    summaryDependsOn: ['available'],
    resolveSummary: resolveBodyRowAvailabilitySummaryFromForm,
    presentation: 'dialog',
  })
}
