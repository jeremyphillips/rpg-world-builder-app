import type { FormValueSync } from '@rpg/ui/form'
import { buildSaveSelectionModeValueSync } from '../../../../lib/forms/mechanics/save-authoring/save-selection-mode-form-sync'

export function buildMonsterSaveSelectionModeValueSyncs(): FormValueSync[] {
  return [
    ...(['actions', 'bonusActions', 'reactions'] as const).map((section) =>
      buildSaveSelectionModeValueSync(section, 'monster-action'),
    ),
    buildSaveSelectionModeValueSync('legendaryActions', 'monster-action', true),
    buildSaveSelectionModeValueSync('traits', 'creature-trait'),
  ]
}
