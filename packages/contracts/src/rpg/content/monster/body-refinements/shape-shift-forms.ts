import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { shapeShiftRows } from '../action/references/action-removal-plan'
import {
  monsterActionSectionRowPath,
  monsterActionSectionRows,
} from '../sections/action-section-access'
import type { MonsterBody } from '../body'

export function refineShapeShiftForms(
  body: MonsterBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  const shapeShifts = shapeShiftRows(body)
  if (shapeShifts.length === 0 || body.forms) return
  for (const located of shapeShifts) {
    const rows = monsterActionSectionRows(body, located.section)
    const index = rows.findIndex((row) => row.id === located.row.id)
    if (index < 0) continue
    addCustomRefinementIssue(ctx, 'Add forms before adding Shape-Shift.', [
      ...prefix,
      ...monsterActionSectionRowPath(located.section, index, 'kind'),
    ])
  }
}
