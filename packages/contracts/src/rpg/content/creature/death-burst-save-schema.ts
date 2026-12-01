import { z } from 'zod'

import { overlayRestoreIdRows } from '../lib/system-overlay/overlay-presets'
import { refineSaveDamageLinkage } from '../lib/resolution/save-damage-linkage'
import {
  effectResolutionFieldShape,
  effectResolutionMethodDraftSchema,
  resolutionEffectDraftSchema,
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
    effects: overlayRestoreIdRows(resolutionEffectDraftSchema),
    selectionMode: resolutionSelectionModeSchema.optional(),
    areaOfEffect: z.unknown().optional(),
    method: effectResolutionMethodDraftSchema.optional(),
  })
  .strip()
  .superRefine((value, ctx) => refineSaveDamageLinkage(value, ctx))

export function refineDeathBurstSaveForPublish(
  save: z.infer<typeof deathBurstSavePublishSchema>,
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  refineMonsterSaveResolution({ familyId: 'death-burst', resolution: save }, ctx, pathPrefix)
}
