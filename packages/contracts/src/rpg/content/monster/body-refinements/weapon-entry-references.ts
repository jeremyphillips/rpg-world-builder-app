import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import {
  monsterActionSectionRowPath,
  monsterActionSectionRows,
  type MonsterActionSectionBody,
} from '../sections/action-section-access'
import { MONSTER_ACTION_SECTIONS } from '../sections/action-sections'

export function refineWeaponEntryReferences(
  body: MonsterActionSectionBody & {
    equipment: readonly { entryId: string }[]
  },
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
  options: { requirePresent: boolean },
): void {
  const equipmentByEntryId = new Set(body.equipment.map((entry) => entry.entryId))
  for (const section of MONSTER_ACTION_SECTIONS) {
    for (const [index, action] of monsterActionSectionRows<{
      kind: string
      equipmentEntryId?: string
    }>(body, section).entries()) {
      if (action.kind !== 'weapon') continue
      const equipmentEntryId = action.equipmentEntryId
      const path = [...prefix, ...monsterActionSectionRowPath(section, index, 'equipmentEntryId')]
      if (!equipmentEntryId) {
        if (options.requirePresent) {
          addCustomRefinementIssue(ctx, 'Weapon action must reference an equipment entry.', path)
        }
        continue
      }
      if (!equipmentByEntryId.has(equipmentEntryId)) {
        addCustomRefinementIssue(ctx, 'Weapon action must reference an equipment entry.', path)
      }
    }
  }
}
