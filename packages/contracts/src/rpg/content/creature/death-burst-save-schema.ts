import { z } from 'zod'

import { refineSaveDamageLinkage } from '../lib/resolution/save-damage-linkage'
import {
  effectResolutionFieldShape,
  effectResolutionMethodDraftSchema,
  resolutionSelectionModeSchema,
} from '../lib/resolution/schema'
import {
  monsterSaveResolutionSchema,
  refineMonsterSaveResolution,
} from '../monster/action/save-refinements'

export const deathBurstSavePublishSchema = monsterSaveResolutionSchema

const {
  areaOfEffect: _areaOfEffectField,
  selectionMode: _selectionModeField,
  ...deathBurstSaveDraftFieldShape
} = effectResolutionFieldShape

export const deathBurstSaveDraftSchema = z
  .object({
    ...deathBurstSaveDraftFieldShape,
    selectionMode: resolutionSelectionModeSchema.optional(),
    areaOfEffect: z.unknown().optional(),
    method: effectResolutionMethodDraftSchema.optional(),
  })
  .strict()
  .superRefine((value, ctx) => refineSaveDamageLinkage(value, ctx))

export function refineDeathBurstSaveForPublish(
  save: z.infer<typeof deathBurstSavePublishSchema>,
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  refineMonsterSaveResolution({ familyId: 'death-burst', resolution: save }, ctx, pathPrefix)
}
