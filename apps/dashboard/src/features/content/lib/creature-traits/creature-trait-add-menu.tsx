/* eslint-disable react-refresh/only-export-components -- add-menu config helpers ship with the menu component */
import { DEFAULT_RESOLUTION_TARGET, defaultCreatureTraitTemplateConfig } from '@rpg/contracts'

export function creatureTraitTemplateRow(templateId: string, id: string): Record<string, unknown> {
  const config = defaultCreatureTraitTemplateConfig(templateId)
  return {
    id,
    kind: 'template',
    templateId,
    ...(config ? { config } : {}),
  }
}

export const CREATURE_TRAIT_CUSTOM_ITEM_ID = 'custom'
export const CREATURE_TRAIT_SAVE_ITEM_ID = 'create:save'

export function createSaveTraitRow(id: string): Record<string, unknown> {
  return {
    id,
    kind: 'save',
    name: '',
    resolution: {
      selectionMode: 'targets',
      target: { ...DEFAULT_RESOLUTION_TARGET },
      method: { kind: 'saving-throw' },
      effects: [],
      outcomes: [
        { result: 'failed-save', effects: [] },
        { result: 'successful-save', effects: [] },
      ],
    },
  }
}
