import type {
  ContentSlotConfig,
  ControlSlotConfig,
  EffectSlotConfig,
  GroupSlotConfig,
  SlotComposition,
  SlotConfig,
} from './form-item.types'

export function slotComposition(config: SlotConfig): SlotComposition {
  return config.composition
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
  switch (config.composition) {
    case 'content':
    case 'effect':
      return config.name
    case 'control':
    case 'group':
      return config.heading?.label ?? config.name
  }
}
