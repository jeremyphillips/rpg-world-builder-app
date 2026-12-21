import {
  MATCHES_EQUIPPED_WEAPON_LABEL,
  MATCHES_OWNED_WEAPON_LABEL,
  isWeaponEquipment,
  resolveWeaponCrossRecommendation,
  weaponReferenceMatchesEquipment,
  type CreatureWeaponProficiencyTarget,
  type Equipment,
  type WeaponInventoryEntry,
} from '@rpg/contracts'
import type { FieldOption, FieldOptionWeaponPossessionRecommendation } from '@rpg/ui/form'

function weaponPossessionRank(
  signal: FieldOptionWeaponPossessionRecommendation | undefined,
): number {
  if (!signal || signal.kind !== 'weapon-possession') return 2
  return signal.possession === 'equipped' ? 0 : 1
}

function withoutWeaponPossessionSignal(option: FieldOption): FieldOption {
  if (option.recommendationSignal?.kind !== 'weapon-possession') return option
  const { recommendationSignal: _signal, ...rest } = option
  return rest
}

/** Specific-weapon options only. Equipped matches, then owned matches, then the original order. */
export function prepareWeaponProficiencyComboboxOptions(args: {
  options: readonly FieldOption[]
  equipmentCatalog: readonly Equipment[]
  targets: readonly CreatureWeaponProficiencyTarget[]
  inventory: readonly WeaponInventoryEntry[]
  selectedIds: ReadonlySet<string>
}): FieldOption[] {
  const decorated = args.options.map((option) => {
    if (args.selectedIds.has(option.value) || option.disabled) {
      return withoutWeaponPossessionSignal(option)
    }

    const weapon = args.equipmentCatalog.find(
      (row) => isWeaponEquipment(row) && weaponReferenceMatchesEquipment(option.value, row),
    )
    if (!weapon || !isWeaponEquipment(weapon)) return withoutWeaponPossessionSignal(option)

    const signal = resolveWeaponCrossRecommendation({
      equipment: weapon,
      targets: args.targets,
      inventory: args.inventory,
    })
    if (signal?.kind !== 'missing_proficiency') return withoutWeaponPossessionSignal(option)

    const possessionSignal: FieldOptionWeaponPossessionRecommendation = {
      kind: 'weapon-possession',
      possession: signal.possession,
    }

    const description =
      signal.possession === 'equipped' ? MATCHES_EQUIPPED_WEAPON_LABEL : MATCHES_OWNED_WEAPON_LABEL

    return {
      ...option,
      recommendationSignal: possessionSignal,
      description,
    }
  })

  return decorated
    .map((option, index) => ({ option, index }))
    .sort(
      (left, right) =>
        weaponPossessionRank(left.option.recommendationSignal) -
          weaponPossessionRank(right.option.recommendationSignal) || left.index - right.index,
    )
    .map((entry) => entry.option)
}

export type WeaponProficiencyMissingRecommendation = {
  grantId: string
  label: string
}

function hasWeaponPossessionSignal(option: FieldOption): option is FieldOption & {
  recommendationSignal: FieldOptionWeaponPossessionRecommendation
} {
  return option.recommendationSignal?.kind === 'weapon-possession'
}

/** Owned or equipped weapons that lack specific proficiency — same eligibility as combobox possession signals. */
export function resolveWeaponProficiencyMissingRecommendations(args: {
  options: readonly FieldOption[]
  equipmentCatalog: readonly Equipment[]
  targets: readonly CreatureWeaponProficiencyTarget[]
  inventory: readonly WeaponInventoryEntry[]
  selectedIds: ReadonlySet<string>
}): WeaponProficiencyMissingRecommendation[] {
  return prepareWeaponProficiencyComboboxOptions(args)
    .filter(hasWeaponPossessionSignal)
    .map((option) => ({
      grantId: option.value,
      label: option.label,
    }))
}
