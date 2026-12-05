import type { z } from 'zod'

import { refineContextualCountInLairExceedsNormal } from '../../../primitives/contextual-count'
import type { MonsterBody } from '../body'

export function refineMonsterLegendaryResistanceTraits(
  traits: MonsterBody['traits'],
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  traits.forEach((trait, index) => {
    if (typeof trait !== 'object' || trait === null || !('kind' in trait)) return
    if (trait.kind !== 'template' || trait.templateId !== 'legendary-resistance') return
    const traitPath = [...prefix, 'traits', index]
    const config = trait.config
    if (!config || typeof config !== 'object' || Array.isArray(config)) return
    const uses = (config as { uses?: { normal?: number; inLair?: number } }).uses
    refineContextualCountInLairExceedsNormal(uses, ctx, [...traitPath, 'config', 'uses', 'inLair'])
  })
}
