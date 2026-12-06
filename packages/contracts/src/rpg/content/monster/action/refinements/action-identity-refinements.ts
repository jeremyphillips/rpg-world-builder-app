import type { z } from 'zod'

import { refineMechanicalIdentityFields } from '../../../preset-family/mechanical-identity-refinements'

type IdentityCarrier = {
  kind?: string
  familyId?: string
  recognizedPresetId?: string
}

export function refineActionIdentityFields(
  action: IdentityCarrier,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): boolean {
  if (!action.kind) return true
  return refineMechanicalIdentityFields('monster-action', action.kind, action, ctx, path)
}
