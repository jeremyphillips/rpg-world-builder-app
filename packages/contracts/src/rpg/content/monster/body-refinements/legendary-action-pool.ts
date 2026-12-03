import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { refineContextualCountInLairExceedsNormal } from '../../../primitives/contextual-count'

type LegendaryPoolBlock = {
  uses?: { normal?: number; inLair?: number }
  actions?: readonly unknown[]
}

function legendaryPoolCountPath(
  prefix: (string | number)[],
  field: 'normal' | 'inLair',
): (string | number)[] {
  return [...prefix, 'legendaryActions', 'uses', field]
}

function refineLegendaryPoolWithoutRows(
  block: LegendaryPoolBlock | undefined,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  const uses = block?.uses
  if (uses?.normal !== undefined) {
    addCustomRefinementIssue(ctx, 'Legendary action uses require a legendary action.', [
      ...legendaryPoolCountPath(prefix, 'normal'),
    ])
  }
  if (uses?.inLair !== undefined) {
    addCustomRefinementIssue(ctx, 'In-lair legendary action uses require a legendary action.', [
      ...legendaryPoolCountPath(prefix, 'inLair'),
    ])
  }
}

function refineLegendaryPoolWithRows(
  block: LegendaryPoolBlock,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  if (block.uses?.normal === undefined) {
    addCustomRefinementIssue(ctx, 'Enter legendary action uses.', [
      ...legendaryPoolCountPath(prefix, 'normal'),
    ])
  }
  refineContextualCountInLairExceedsNormal(
    block.uses,
    ctx,
    legendaryPoolCountPath(prefix, 'inLair'),
  )
}

export function refineLegendaryActionPool(
  body: { legendaryActions?: LegendaryPoolBlock },
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  const block = body.legendaryActions
  const hasRows = (block?.actions?.length ?? 0) > 0
  if (!hasRows) {
    refineLegendaryPoolWithoutRows(block, ctx, prefix)
    return
  }
  refineLegendaryPoolWithRows(block!, ctx, prefix)
}
