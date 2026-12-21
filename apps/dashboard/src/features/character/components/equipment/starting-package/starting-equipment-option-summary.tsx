import type { ReactNode } from 'react'

import type { StartingEquipmentOptionSummary } from '@rpg/contracts'
import {
  SelectionOptionCard,
  type SelectionOptionCardDensity,
  type SelectionOptionCardHeaderActionDescriptor,
  type SelectionOptionCardHeaderMenuDescriptor,
} from '@rpg/ui'

import {
  EQUIPMENT_CHANGE_PACKAGE_LABEL,
  EQUIPMENT_SELECTED_PACKAGE_EYEBROW,
} from '../../../lib/equipment/equipment-step.lib'

import { StartingEquipmentTierContribution } from './starting-equipment-tier-contribution'

export type StartingEquipmentOptionSummaryCardProps = {
  summary: StartingEquipmentOptionSummary
  density: SelectionOptionCardDensity
  onChangePackage: () => void
  showChangePackage?: boolean
  titleAdornment?: ReactNode
  headerAction?: SelectionOptionCardHeaderActionDescriptor
  headerMenu?: SelectionOptionCardHeaderMenuDescriptor
  description?: string
  /** Owned-equipment advisory sentences for this package. */
  advisoryLabels?: readonly string[]
  embedded?: ReactNode
  embeddedTone?: 'divider' | 'panel'
}

export function StartingEquipmentOptionSummaryCard({
  summary,
  density,
  onChangePackage,
  showChangePackage = true,
  titleAdornment,
  headerAction,
  headerMenu,
  description,
  advisoryLabels = [],
  embedded,
  embeddedTone,
}: StartingEquipmentOptionSummaryCardProps) {
  const resolvedHeaderAction: SelectionOptionCardHeaderActionDescriptor | undefined =
    headerAction ??
    (showChangePackage
      ? {
          label: EQUIPMENT_CHANGE_PACKAGE_LABEL,
          onClick: onChangePackage,
        }
      : undefined)

  return (
    <SelectionOptionCard
      selected
      density={density}
      headerEyebrow={EQUIPMENT_SELECTED_PACKAGE_EYEBROW}
      headerAction={resolvedHeaderAction}
      headerMenu={headerMenu}
      label={summary.label}
      titleAdornment={titleAdornment}
      description={description ?? summary.description}
      summaryContent={<StartingEquipmentTierContribution summary={summary} />}
      summaryLines={[...advisoryLabels]}
      embedded={embedded}
      {...(embeddedTone ? { embeddedTone } : {})}
    />
  )
}
