import { getDamageTypeLabel } from '../../vocab/damage/vocabulary'
import type { CreatureTraitFormatRow } from './format-configurable-trait'

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

/** Config-derived display titles for configurable presets (ignores nameOverride). */
export function formatConfigurableCreatureTraitName(
  trait: CreatureTraitFormatRow,
): string | undefined {
  switch (trait.definitionId) {
    case 'amphibiousness': {
      const hasInterval =
        isPositiveInt(trait.submersionCount) &&
        (trait.submersionUnit === 'minute' || trait.submersionUnit === 'hour')
      return hasInterval ? 'Limited Amphibiousness' : 'Amphibious'
    }
    case 'damage-absorption': {
      const typeId = trait.damageTypeId?.trim()
      if (!typeId) return undefined
      return `${getDamageTypeLabel(typeId)} Absorption`
    }
    default:
      return undefined
  }
}

export function resolveConfigurableCreatureTraitTitle(
  trait: CreatureTraitFormatRow,
  fallbackLabel: string,
): string {
  const override = trait.nameOverride?.trim()
  if (override) return override
  return formatConfigurableCreatureTraitName(trait) ?? fallbackLabel
}
