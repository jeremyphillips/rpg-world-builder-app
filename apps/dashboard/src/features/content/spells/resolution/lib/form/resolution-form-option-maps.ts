import {
  getResolutionProximityKindLabel,
  getResolutionSelectionModeLabel,
  getResolutionTargetCountKindLabel,
  getResolutionTargetKindLabel,
  getSpellApplicationPatternKindLabel,
  getSpellResolutionAttackTypeLabel,
  RESOLUTION_APPLICATION_AMOUNT_ENTRIES,
  RESOLUTION_APPLICATION_AMOUNTS,
  RESOLUTION_PROXIMITY_KINDS,
  RESOLUTION_SELECTION_MODES,
  RESOLUTION_TARGET_COUNT_KINDS,
  RESOLUTION_TARGET_KINDS,
  SPELL_APPLICATION_PATTERN_KINDS,
  SPELL_RESOLUTION_ATTACK_TYPES,
  type ResolutionApplicationAmount,
  type ResolutionProximityKind,
  type ResolutionSelectionMode,
  type ResolutionTargetCountKind,
  type ResolutionTargetKind,
  type SpellApplicationPatternKind,
  type SpellResolutionAttackType,
} from '@rpg/contracts'
import { toOptions, type FieldOption } from '@rpg/ui/form'

import { buildAbilitySelectOptions } from '@/features/content/lib/forms/mechanics/save-authoring/save-ability-field'

export const RESOLUTION_OUTCOME_AMOUNT_OPTIONS: FieldOption[] = toOptions(
  RESOLUTION_APPLICATION_AMOUNTS,
  Object.fromEntries(
    RESOLUTION_APPLICATION_AMOUNTS.map((amount) => [
      amount,
      RESOLUTION_APPLICATION_AMOUNT_ENTRIES[amount].label,
    ]),
  ) as Record<ResolutionApplicationAmount, string>,
)

export function spellOutcomeAmountOptionsExcludingNone(): FieldOption[] {
  return RESOLUTION_OUTCOME_AMOUNT_OPTIONS.filter((option) => option.value !== 'none')
}

export const RESOLUTION_APPLICATION_PATTERN_NONE_OPTION = {
  value: 'none',
  label: 'None',
} as const

export const RESOLUTION_APPLICATION_PATTERN_OPTIONS: FieldOption[] = [
  RESOLUTION_APPLICATION_PATTERN_NONE_OPTION,
  ...toOptions(
    SPELL_APPLICATION_PATTERN_KINDS,
    Object.fromEntries(
      SPELL_APPLICATION_PATTERN_KINDS.map((kind) => [
        kind,
        getSpellApplicationPatternKindLabel(kind),
      ]),
    ) as Record<SpellApplicationPatternKind, string>,
  ),
]

export const RESOLUTION_METHOD_KIND_OPTIONS: FieldOption[] = [
  { value: 'attack', label: 'Spell attack' },
  { value: 'saving-throw', label: 'Saving throw' },
  { value: 'automatic', label: 'Automatic' },
]

export const resolutionTargetKindOptions: FieldOption[] = toOptions(
  RESOLUTION_TARGET_KINDS,
  Object.fromEntries(
    RESOLUTION_TARGET_KINDS.map((kind) => [kind, getResolutionTargetKindLabel(kind)]),
  ) as Record<ResolutionTargetKind, string>,
)

export const resolutionAttackTypeOptions: FieldOption[] = toOptions(
  SPELL_RESOLUTION_ATTACK_TYPES,
  Object.fromEntries(
    SPELL_RESOLUTION_ATTACK_TYPES.map((attackType) => [
      attackType,
      getSpellResolutionAttackTypeLabel(attackType),
    ]),
  ) as Record<SpellResolutionAttackType, string>,
)

export const resolutionSaveAbilityOptions: FieldOption[] = buildAbilitySelectOptions()

export const resolutionSelectionModeOptions: FieldOption[] = toOptions(
  RESOLUTION_SELECTION_MODES,
  Object.fromEntries(
    RESOLUTION_SELECTION_MODES.map((mode) => [mode, getResolutionSelectionModeLabel(mode)]),
  ) as Record<ResolutionSelectionMode, string>,
)

export const resolutionCountKindOptions: FieldOption[] = toOptions(
  RESOLUTION_TARGET_COUNT_KINDS,
  Object.fromEntries(
    RESOLUTION_TARGET_COUNT_KINDS.map((kind) => [kind, getResolutionTargetCountKindLabel(kind)]),
  ) as Record<ResolutionTargetCountKind, string>,
)

export const resolutionProximityKindOptions: FieldOption[] = toOptions(
  RESOLUTION_PROXIMITY_KINDS,
  Object.fromEntries(
    RESOLUTION_PROXIMITY_KINDS.map((kind) => [kind, getResolutionProximityKindLabel(kind)]),
  ) as Record<ResolutionProximityKind, string>,
)
