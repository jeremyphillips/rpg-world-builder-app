// Re-export weapon/armor helpers and damage schemas for consumers.
export {
  averageWeaponDamage,
  formatWeaponDamage,
  formatWeaponProperties,
  formatWeaponRange,
  weaponDamageSchema,
  weaponDamageTypeSchema,
  weaponRangeSchema,
  type WeaponDamage,
  type WeaponDamageType,
  type WeaponRange,
} from './weapon-variant'

export {
  formatToolUtilizeAction,
  formatToolUtilizes,
  toolUtilizeActionSchema,
  type ToolUtilizeAction,
} from './tool-variant'

export {
  ARMOR_MATERIALS,
  armorMaterialSchema,
  getArmorAcDisplay,
  getArmorMaterialEntry,
  getArmorMaterialLabel,
  type ArmorMaterial,
} from './armor-variant'

export { equipmentBaseSchema, type EquipmentBaseFields } from './base'

export { canPurchaseEquipment } from './can-purchase-equipment'

export { formatEquipmentCostLabel } from './format-equipment-cost-label'

export {
  buildEquipmentPickerSearchText,
  getEquipmentSearchDescription,
  getEquipmentSearchKindLabel,
  getEquipmentSearchName,
  getEquipmentSearchSlug,
  getEquipmentSearchTags,
} from './format-equipment-picker-metadata'

export {
  formatWeaponMasteryModeHint,
  formatWeaponPropertyModeHint,
} from './weapon-mode-compatibility-messages'

export { equipmentVariantValidationMessages } from './equipment-variant-messages'

export {
  formatHolySymbolUsage,
  getHolySymbolUsageLabel,
  HOLY_SYMBOL_USAGE_ENTRIES,
  HOLY_SYMBOL_USAGES,
  holySymbolUsageSchema,
  type HolySymbolUsage,
} from '../../vocab/equipment/holy-symbol-usage'

export {
  EQUIPMENT_MODIFIER_KINDS,
  equipmentModifierKindSchema,
  equipmentModifierSchema,
  SPELLCASTING_FOCUS_GEAR_KINDS,
  spellcastingFocusGearKindSchema,
  spellcastingFocusModifierSchema,
  type EquipmentModifier,
  type EquipmentModifierKind,
  type SpellcastingFocusGearKind,
  type SpellcastingFocusModifier,
} from './instance/modifier'

export {
  EQUIPMENT_EFFECT_BONUS_MIN,
  EQUIPMENT_EFFECT_BONUS_MAX,
  equipmentBonusEffectSchema,
  equipmentAdjustmentSchema,
  nextNonZeroBonus,
  type EquipmentAdjustment,
  type EquipmentBonusEffect,
} from './instance/effect'

export {
  MAGIC_PROPERTY_APPLIES_TO,
  magicPropertyAppliesToSchema,
  magicPropertyConfigurationSchema,
  magicPropertyDefinitionSchema,
  equipmentMagicPropertyEntrySchema,
  equipmentMagicPropertyPresetEntrySchema,
  equipmentMagicPropertyCustomEntrySchema,
  equipmentMagicPropertyPresetBrowseChoice,
  isConfigurableOnHitMagicProperty,
  type MagicPropertyAppliesTo,
  type MagicPropertyConfiguration,
  type MagicPropertyDefinition,
  type MagicPropertyDefinitionProvider,
  type EquipmentMagicPropertyEntry,
  type PresetPropertyBrowseAction,
  type PresetPropertyBrowseChoice,
} from './instance/magic-property'

export { normalizeEquipmentInstance } from './instance/normalize-equipment-instance'
export { refineEquipmentInstanceInvariants } from './instance/instance-invariants'
export {
  resolveEquipmentMagicProperties,
  type ResolvedEquipmentMagicProperties,
  type ResolvedEquipmentMagicPropertyPreset,
} from './instance/resolve-equipment-magic-properties'
export {
  resolveEquipmentMagicPropertyOnHitEffects,
  resolveMagicPropertyPresetOnHitEffects,
  type ResolvedEquipmentMagicPropertyOnHitEffect,
} from './instance/resolve-equipment-magic-property-on-hit-effects'
export {
  validateEquipmentMagicProperties,
  EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE,
} from './instance/validate-equipment-magic-properties'
export {
  resolveEquipmentEntryEffectTotals,
  type EquipmentEffectTotals,
} from './instance/equipment-effect-totals'
export {
  resolveEquipmentEffectWarnings,
  EQUIPMENT_EFFECT_WARNING,
  type EquipmentEffectWarning,
  type EquipmentEffectWarningCode,
} from './instance/equipment-effect-warnings'
export { equipmentInstanceSchema, type EquipmentInstance } from './instance/instance'
export {
  resolveEquipmentInstanceSummary,
  EQUIPMENT_INSTANCE_VISIBLE_PROPERTY_NAME_LIMIT,
  type EquipmentInstanceIntegrityWarning,
  type EquipmentInstanceSummary,
  type ResolveEquipmentInstanceSummaryOptions,
} from './instance/resolve-equipment-instance-summary'
export {
  adjustmentBonusOnTarget,
  adjustmentMetadataSegments,
  enhancementBonusOnTarget,
  formatEquipmentEffectSourceSegments,
  formatEquipmentMechanicalComponentSegments,
  formatEquipmentMechanicalComponentsForTarget,
} from './instance/equipment-mechanical-metadata'
export { resolveEquipmentInstanceReferenceLabel } from './instance/resolve-equipment-instance-reference-label'
export { formatEquipmentEntryDisplayToken } from './instance/equipment-entry-display-token'

export * from './equipment-catalog-context'
export * from './equipment-reference'

export {
  getEquipmentSpellcastingGearKind,
  type AdventuringGearEquipmentKindFields,
} from './adventuring-gear-variant'

export { getEquipmentAbilityScoreRequirements } from './equipment-ability-score-requirements'

export {
  getSpellcastingGearKindEntry,
  getSpellcastingGearKindLabel,
  isSpellcastingFocusGearKind,
  isSpellcastingGearKind,
  SPELLCASTING_GEAR_KIND_ENTRIES,
  SPELLCASTING_GEAR_KINDS,
  spellcastingGearKindSchema,
  type SpellcastingGearKind,
} from '../../vocab/equipment/spellcasting-gear-kind'

export {
  EQUIPMENT_KIND_ENTRIES,
  EQUIPMENT_KIND_LABELS,
  EQUIPMENT_KINDS,
  equipmentKindSchema,
  getEquipmentKindCollectionLabel,
  getEquipmentKindCompactLabel,
  getEquipmentKindEntry,
  getEquipmentKindLabel,
  type EquipmentKind,
} from '../../vocab/equipment/kind'

export * from './body'
export { isEquipmentStackable } from './stackable'
export { resolveCreatureArmorSlot, type CreatureArmorSlot } from './armor-slot'
