import { formatFieldMessage } from '@rpg/contracts'
import type { ButtonDropdownItem, ButtonDropdownLeafItem } from '@rpg/ui'

import {
  isAcquisitionFamilyOption,
  isAcquisitionNavigationGroupOption,
  type AcquisitionFamilyOption,
  type AcquisitionMenuOption,
  type AcquisitionNavigationGroupOption,
  type AcquisitionOption,
} from './acquisition.types'
import { familyNavigationItemId, groupNavigationItemId } from './preset-family-acquisition.lib'

/** Maps acquisition options to dropdown rows; decodes validation message transport for UI copy. */
export function toAcquisitionDropdownItem(option: AcquisitionOption): ButtonDropdownLeafItem {
  const supportingMetadata = supportingLineMetadata(option)
  const unavailable = option.availability.status === 'unavailable' ? option.availability : undefined

  return {
    kind: 'leaf',
    id: option.id,
    label: option.label,
    ...(option.externalLabel !== undefined ? { externalLabel: option.externalLabel } : {}),
    groupId: option.groupId,
    searchTerms: option.searchTerms,
    search: option.search,
    classification: option.classification,
    metadata: unavailable ? readyDescriptionText(option) : supportingMetadata,
    ...(unavailable
      ? {
          disabled: true as const,
          disabledReason: formatFieldMessage(unavailable.message),
        }
      : {}),
  }
}

export function toAcquisitionDropdownItems(
  options: readonly AcquisitionMenuOption[],
): ButtonDropdownItem[] {
  return options.map((option) => {
    if (isAcquisitionFamilyOption(option)) {
      return toAcquisitionFamilyDropdownItem(option)
    }
    if (isAcquisitionNavigationGroupOption(option)) {
      return toAcquisitionNavigationGroupDropdownItem(option)
    }
    return toAcquisitionDropdownItem(option)
  })
}

function toAcquisitionFamilyDropdownItem(option: AcquisitionFamilyOption): ButtonDropdownItem {
  const unavailable = option.availability.status === 'unavailable' ? option.availability : undefined
  return {
    kind: 'family',
    id: familyNavigationItemId(option.familyId),
    label: option.label,
    groupId: option.groupId,
    ...(unavailable
      ? {
          disabled: true as const,
          disabledReason: formatFieldMessage(unavailable.message),
        }
      : {}),
    children: option.children.map((child) => toAcquisitionDropdownItem(child)),
  }
}

function toAcquisitionNavigationGroupDropdownItem(
  option: AcquisitionNavigationGroupOption,
): ButtonDropdownItem {
  const unavailable = option.availability.status === 'unavailable' ? option.availability : undefined
  return {
    kind: 'family',
    id: groupNavigationItemId(option.navigationGroupId),
    label: option.label,
    groupId: option.groupId,
    ...(unavailable
      ? {
          disabled: true as const,
          disabledReason: formatFieldMessage(unavailable.message),
        }
      : {}),
    children: option.children.map((child) => toAcquisitionDropdownItem(child)),
  }
}

function readyDescriptionText(option: AcquisitionOption): string | undefined {
  if (!option.description || option.description.status !== 'ready') return undefined
  return option.description.text
}

function supportingLineMetadata(option: AcquisitionOption): string | undefined {
  if (!option.description) return undefined
  if (option.description.status === 'ready') return option.description.text
  return formatFieldMessage(option.description.message)
}
