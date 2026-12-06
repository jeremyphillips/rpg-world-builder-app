import {
  MONSTER_SECTION_KINDS,
  monsterSectionAllowsKind,
  type MonsterActionSection,
} from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'
import { buildSaveSelectionModeValueSync } from '../../../../lib/forms/mechanics/save-authoring/save-selection-mode-form-sync'

export function buildMonsterSaveSelectionModeValueSyncs(): FormValueSync[] {
  return [
    ...(Object.keys(MONSTER_SECTION_KINDS) as MonsterActionSection[])
      .filter((section) => monsterSectionAllowsKind(section, 'save'))
      .map((section) =>
        buildSaveSelectionModeValueSync(section, 'monster-action', section === 'legendaryActions'),
      ),
    buildSaveSelectionModeValueSync('traits', 'creature-trait'),
  ]
}
