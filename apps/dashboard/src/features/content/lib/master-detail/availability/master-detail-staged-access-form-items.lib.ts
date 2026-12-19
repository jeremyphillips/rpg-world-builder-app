import type { FormItem } from '@rpg/ui/form'

import { buildSpellcastingFeatureAvailabilityFormFields } from '../../../classes/lib/class-spellcasting-feature-availability-form-fields'
import { buildBodyCampaignAccessStagedFieldItems } from '../../campaign-access/body-campaign-access-form-fields'
import type { MasterDetailAvailabilityDialogHost } from './master-detail-availability-dialog-host.types'

/** Extracts flat staged field items from a sealed dialog host binding. */
export function masterDetailStagedAccessFormItemsFromHost(
  host: MasterDetailAvailabilityDialogHost,
): FormItem[] {
  if (host.stagedFormItems?.length) return host.stagedFormItems

  const [group] = host.formItems
  if (group && typeof group === 'object' && 'kind' in group && group.kind === 'group') {
    return [
      {
        ...group,
        disclosure: undefined,
        fields: group.fields ?? [],
      },
    ]
  }
  return host.formItems
}

export function buildSpellcastingStagedAvailabilityFormItems(
  fieldId: string,
  namePrefix: string,
): FormItem[] {
  const [group] = buildSpellcastingFeatureAvailabilityFormFields(fieldId, namePrefix)
  if (!group || typeof group !== 'object' || !('fields' in group)) return []
  return [
    {
      ...group,
      disclosure: undefined,
      fields: group.fields ?? [],
    },
  ]
}
