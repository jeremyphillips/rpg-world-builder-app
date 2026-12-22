import { describe, expect, it } from 'vitest'

import type { Monster } from '../../../../content/monster'
import type { MonsterAction } from '../../../../content/monster/action/index'
import {
  buildSpellDisplayContext,
  MONSTER_UNRESOLVED_CATALOG_REFERENCE,
  resolveActionStatBlockRulesFacing,
} from '../resolve-action-stat-block-rules-facing'

function spellContext(monster: Monster) {
  return buildSpellDisplayContext({
    monster,
    equipmentById: new Map(),
    catalogState: 'ready',
    magicPropertyProvider: () => undefined,
  })
}

describe('resolveActionStatBlockRulesFacing multiattack', () => {
  it('keeps partial primary prose with an unresolved reference suffix', () => {
    const actions = [
      { id: 'bite', kind: 'natural-weapon', name: 'Bite' },
      {
        id: 'multiattack',
        kind: 'multiattack',
        name: 'Multiattack',
        steps: [
          { count: 1, actionIds: ['bite'] },
          { count: 1, actionIds: ['missing'] },
        ],
      },
    ] as MonsterAction[]
    const monster = {
      name: 'Wolf',
      actions,
      bonusActions: [],
      reactions: [],
      equipment: [],
      legendaryActions: { uses: { normal: 0 }, actions: [] },
    } as unknown as Monster

    const facing = resolveActionStatBlockRulesFacing(
      actions[1]!,
      'actions',
      null,
      'ready',
      spellContext(monster),
      new Map(),
    )

    expect(facing.descriptionHtml).toMatch(/makes one bite attack/i)
    expect(facing.descriptionHtml).toContain(MONSTER_UNRESOLVED_CATALOG_REFERENCE)
  })
})
