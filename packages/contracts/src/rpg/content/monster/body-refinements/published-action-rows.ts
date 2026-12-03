import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { refineMonsterActionShape } from '../action'
import {
  monsterActionSectionRowPath,
  monsterActionSectionRows,
} from '../sections/action-section-access'
import { MONSTER_ACTION_SECTIONS } from '../sections/action-sections'
import type { MonsterBody } from '../body'

function refinePublishedReactionTrigger(
  action: { kind: string; trigger?: { text?: string } },
  section: string,
  path: (string | number)[],
  ctx: z.RefinementCtx,
): void {
  if (section !== 'reactions') return
  if (action.kind !== 'custom' && action.kind !== 'action-reference') return
  if (action.trigger?.text?.trim()) return
  addCustomRefinementIssue(ctx, 'Trigger is required.', [...path, 'trigger'])
}

export function refinePublishedActionRows(
  body: MonsterBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  for (const section of MONSTER_ACTION_SECTIONS) {
    for (const [index, action] of monsterActionSectionRows(body, section).entries()) {
      const path = [...prefix, ...monsterActionSectionRowPath(section, index)]
      refineMonsterActionShape(action as Parameters<typeof refineMonsterActionShape>[0], ctx, path)
      refinePublishedReactionTrigger(
        action as Parameters<typeof refinePublishedReactionTrigger>[0],
        section,
        path,
        ctx,
      )
    }
  }
}
