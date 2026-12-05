import type { z } from 'zod'

import { refineCreatureTraitTemplate } from './validate'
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

/** Shared validation of a content template assignment without a host attachment. */
export function refineContentTemplateTrait(
  trait: TemplateTraitIdentityCarrier & { kind: 'template'; config?: unknown },
  ctx: z.RefinementCtx,
): void {
  refineCreatureTraitTemplate(trait, ctx)
  refineTemplateTraitIdentityFields(trait, ctx, [])
}
