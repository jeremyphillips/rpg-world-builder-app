import type { z } from 'zod'

import { refineMechanicalIdentityFields } from '../../preset-family/mechanical-identity-refinements'

type TraitPresetIdentityCarrier = {
  definitionId?: string
  familyId?: string
  recognizedPresetId?: string
}

type TemplateTraitIdentityCarrier = {
  templateId?: string
  familyId?: string
  recognizedPresetId?: string
}

export function refineTraitPresetIdentityFields(
  trait: TraitPresetIdentityCarrier,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  const definitionId = trait.definitionId
  if (!definitionId) return
  refineMechanicalIdentityFields('creature-trait', definitionId, trait, ctx, path)
}

export function refineTemplateTraitIdentityFields(
  trait: TemplateTraitIdentityCarrier,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  const definitionId = trait.templateId
  if (!definitionId) return
  refineMechanicalIdentityFields('creature-trait', definitionId, trait, ctx, path)
}
