import { loadSeedMagicProperties } from '@rpg/catalog/magic-properties'
import {
  adjustmentBonusOnTarget,
  enhancementBonusOnTarget,
  equipmentMagicPropertyPresetBrowseChoice,
  EQUIPMENT_EFFECT_TARGET_ENTRIES,
  formatAttackOnHitEffectSummarySegment,
  resolveEquipmentMagicPropertyOnHitEffects,
  type Equipment,
  type EquipmentEffectTarget,
  type EquipmentEffectTotals,
  type EquipmentInstance,
  type MagicPropertyDefinition,
  type MagicPropertyDefinitionProvider,
  type PresetPropertyBrowseChoice,
  type ResolvedEquipmentMagicProperties,
  type SystemRulesetId,
} from '@rpg/contracts'

import type { PropertyBrowseDraft } from './equipment-editor-types'

const MECHANICAL_MODIFIER_TARGETS = [
  'damage_roll',
  'attack_roll',
  'armor_class',
] as const satisfies readonly EquipmentEffectTarget[]

export type { PresetPropertyBrowseAction, PresetPropertyBrowseChoice } from '@rpg/contracts'

function equipmentArmorRole(item: Equipment): 'body-armor' | 'shield' | 'other' {
  if (item.kind !== 'armor') return 'other'
  return item.category === 'shields' ? 'shield' : 'body-armor'
}

export function equipmentInstanceEditorKindHeadline(item: Equipment | undefined): string {
  if (!item) return 'Edit gear'
  if (item.kind === 'weapon') return 'Edit weapon'
  if (item.kind === 'armor') {
    return equipmentArmorRole(item) === 'shield' ? 'Edit shield' : 'Edit armor'
  }
  return 'Edit gear'
}

export function allowedEffectTargetsForEquipment(
  item: Equipment | undefined,
): EquipmentEffectTarget[] {
  if (!item) return ['armor_class']
  if (item.kind === 'weapon') return ['attack_roll', 'damage_roll']
  return ['armor_class']
}

export function magicPropertyAppliesToItem(
  definition: MagicPropertyDefinition,
  item: Equipment,
): boolean {
  if (item.kind === 'weapon') return definition.appliesTo.includes('weapon')
  if (item.kind === 'armor') {
    const role = equipmentArmorRole(item)
    if (role === 'shield') return definition.appliesTo.includes('shield')
    return definition.appliesTo.includes('armor')
  }
  return false
}

export function listPresetMagicPropertiesForItem(
  rulesetId: SystemRulesetId,
  item: Equipment,
): MagicPropertyDefinition[] {
  return loadSeedMagicProperties(rulesetId).filter((row) => magicPropertyAppliesToItem(row, item))
}

export function effectTargetLabel(target: EquipmentEffectTarget): string {
  return EQUIPMENT_EFFECT_TARGET_ENTRIES[target].label
}

export function effectTargetDescription(target: EquipmentEffectTarget): string {
  return EQUIPMENT_EFFECT_TARGET_ENTRIES[target].description
}

export function stripMagicPropertiesOnDone(draft: EquipmentInstance): EquipmentInstance {
  if (draft.magical) return draft
  const { magicProperties: _magicProperties, ...rest } = draft
  return rest
}

export function createDefaultMagicPropertyProvider(
  rulesetId: SystemRulesetId,
): MagicPropertyDefinitionProvider {
  const byId = new Map(loadSeedMagicProperties(rulesetId).map((row) => [row.id, row]))
  return (id) => byId.get(id)
}

export function overlappingMechanicalModifierTargets(args: {
  draft: EquipmentInstance
  magic: ResolvedEquipmentMagicProperties
  totals: EquipmentEffectTotals
}): EquipmentEffectTarget[] {
  return MECHANICAL_MODIFIER_TARGETS.filter(
    (target) =>
      enhancementBonusOnTarget(args.magic, target) !== 0 ||
      adjustmentBonusOnTarget(args.draft, target) !== 0,
  )
}

export function equipmentOnHitEffectSummarySegments(
  magic: ResolvedEquipmentMagicProperties,
): string[] {
  return resolveEquipmentMagicPropertyOnHitEffects(magic).map((row) =>
    formatAttackOnHitEffectSummarySegment(row.effect),
  )
}

export function shouldShowEquipmentEffectsSummary(args: {
  draft: EquipmentInstance
  magic: ResolvedEquipmentMagicProperties
  totals: EquipmentEffectTotals
}): boolean {
  return (
    overlappingMechanicalModifierTargets(args).length > 0 ||
    equipmentOnHitEffectSummarySegments(args.magic).length > 0
  )
}

export function filterPresetMagicPropertiesForBrowse(
  presets: readonly MagicPropertyDefinition[],
  draft: PropertyBrowseDraft,
): MagicPropertyDefinition[] {
  const query = draft.query.trim().toLowerCase()
  return presets.filter((row) => {
    if (draft.category === 'enhancement' && row.category !== 'enhancement') return false
    if (!query) return true
    return row.name.toLowerCase().includes(query)
  })
}

export function presetPropertyBrowseChoice(
  sessionDraft: EquipmentInstance,
  propertyId: string,
  definition: MagicPropertyDefinition | undefined,
  provider: MagicPropertyDefinitionProvider,
): PresetPropertyBrowseChoice {
  return equipmentMagicPropertyPresetBrowseChoice({
    magicProperties: sessionDraft.magicProperties,
    propertyId,
    definition,
    provider,
  })
}
