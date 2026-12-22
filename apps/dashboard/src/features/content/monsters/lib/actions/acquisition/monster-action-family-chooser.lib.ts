import {
  getPresetFamily,
  monsterSectionAllowsPreset,
  type MonsterActionRowLike,
} from '@rpg/contracts'

import {
  familyNavigationItemId,
  isAcquisitionFamilyOption,
  type AcquisitionFamilyOption,
  type AcquisitionMenuDescriptor,
  type AcquisitionMenuOption,
} from '../../../../lib/acquisition'
import {
  MONSTER_ACTION_ACQUISITION_GROUPS,
  monsterActionAcquisitionItems,
} from './monster-action-acquisition'

export type MonsterActionFamilyReference = {
  definitionId: string
  familyId: string
}

export type MonsterActionFamilyChooserAcquisitionContext = Omit<
  Parameters<typeof monsterActionAcquisitionItems>[0],
  'section'
>

function findAcquisitionFamilyInMenu(
  options: readonly AcquisitionMenuOption[],
  familyId: string,
): AcquisitionFamilyOption | undefined {
  for (const option of options) {
    if (isAcquisitionFamilyOption(option) && option.familyId === familyId) {
      return option
    }
  }
  return undefined
}

export function monsterActionRowMatchesFamilyReference(
  row: MonsterActionRowLike,
  reference: MonsterActionFamilyReference,
): boolean {
  if (row.kind !== reference.definitionId) return false
  if (row.familyId === reference.familyId) return true
  if (!row.recognizedPresetId) return false
  const family = getPresetFamily('monster-action', reference.definitionId, reference.familyId)
  return family?.presets.some((preset) => preset.id === row.recognizedPresetId) ?? false
}

/** Whether the Actions-section family recommendation offer should be hidden. */
export function monsterActionFamilyRecommendationSuppressed(
  actions: readonly MonsterActionRowLike[],
  reference: MonsterActionFamilyReference,
): boolean {
  return actions.some((row) => monsterActionRowMatchesFamilyReference(row, reference))
}

export type OpenMonsterActionFamilyChooserResult =
  | {
      status: 'ready'
      familyNavId: string
      familyLabel: string
      menu: AcquisitionMenuDescriptor
    }
  | { status: 'unavailable' }

/**
 * Opens the policy-filtered Actions acquisition menu at a preset family
 * (generic + preset children). Does not bypass availability rules.
 */
export function openFamilyChooser(input: {
  definitionId: string
  familyId: string
  acquisition: MonsterActionFamilyChooserAcquisitionContext
}): OpenMonsterActionFamilyChooserResult {
  if (
    !monsterSectionAllowsPreset('actions', {
      definitionId: input.definitionId,
      familyId: input.familyId,
    })
  ) {
    return { status: 'unavailable' }
  }
  const familyRegistration = getPresetFamily('monster-action', input.definitionId, input.familyId)
  if (!familyRegistration) return { status: 'unavailable' }

  const options = monsterActionAcquisitionItems({ ...input.acquisition, section: 'actions' })
  const familyOption = findAcquisitionFamilyInMenu(options, input.familyId)
  if (!familyOption || familyOption.availability.status === 'unavailable') {
    return { status: 'unavailable' }
  }

  return {
    status: 'ready',
    familyNavId: familyNavigationItemId(input.familyId),
    familyLabel: familyOption.label,
    menu: {
      label: familyOption.label,
      groups: [...MONSTER_ACTION_ACQUISITION_GROUPS],
      options,
    },
  }
}
