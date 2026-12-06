import type {
  ContentSlotConfig,
  ControlSlotConfig,
  EffectSlotConfig,
  GroupSlotConfig,
  LegacySlotConfig,
  SlotComposition,
  SlotConfig,
} from './form-item.types'

export function isLegacySlotConfig(config: SlotConfig): config is LegacySlotConfig {
  return config.composition === undefined
}

export function slotComposition(config: SlotConfig): SlotComposition | 'legacy' {
  return config.composition ?? 'legacy'
}

export function isControlSlotConfig(config: SlotConfig): config is ControlSlotConfig {
  return config.composition === 'control'
}

export function isGroupSlotConfig(config: SlotConfig): config is GroupSlotConfig {
  return config.composition === 'group'
}

export function isContentSlotConfig(config: SlotConfig): config is ContentSlotConfig {
  return config.composition === 'content'
}

export function isEffectSlotConfig(config: SlotConfig): config is EffectSlotConfig {
  return config.composition === 'effect'
}

export function slotRegistryLabel(config: SlotConfig): string {
  if (config.composition === 'content' || config.composition === 'effect') {
    return config.name
  }
  if (config.composition === 'control' || config.composition === 'group') {
    return config.heading?.label ?? config.name
  }
  return config.heading?.label ?? config.name
}
