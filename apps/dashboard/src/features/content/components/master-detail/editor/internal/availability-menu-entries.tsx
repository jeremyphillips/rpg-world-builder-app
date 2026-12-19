import { ActionIcon } from '@rpg/ui'

import type { DetailOverflowMenuEntry } from '../../../../lib/detail/detail-overflow-actions'
import type { MasterDetailAvailabilityCapability } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import { masterDetailAvailabilityCapabilitySupportsMenu } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import {
  MASTER_DETAIL_ROW_AVAILABLE_IN_CAMPAIGN_LABEL,
  MASTER_DETAIL_ROW_CAMPAIGN_AVAILABILITY_COMMAND_LABEL,
} from '../../../../lib/master-detail/availability/resolve-master-detail-availability-capability'

const OVERFLOW_MENU_ICON_STEP = 'md' as const

/** Maps the central capability contract to overflow menu entries owned by the shell. */
export function buildMasterDetailAvailabilityMenuEntries(
  capability: MasterDetailAvailabilityCapability,
): DetailOverflowMenuEntry[] {
  if (!masterDetailAvailabilityCapabilitySupportsMenu(capability)) {
    return []
  }

  if (capability.kind === 'boolean') {
    return [
      {
        kind: 'toggle',
        id: 'available-in-campaign',
        label: MASTER_DETAIL_ROW_AVAILABLE_IN_CAMPAIGN_LABEL,
        checked: capability.checked,
        onCheckedChange: capability.onCheckedChange,
      },
    ]
  }

  return [
    {
      id: 'campaign-availability',
      label: MASTER_DETAIL_ROW_CAMPAIGN_AVAILABILITY_COMMAND_LABEL,
      icon: <ActionIcon action="edit" size={OVERFLOW_MENU_ICON_STEP} />,
      onSelect: () => capability.onOpenSettings(),
    },
  ]
}
