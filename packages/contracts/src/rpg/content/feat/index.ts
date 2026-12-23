import { z } from 'zod'
import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'

import { overlayDeleteIdRows } from '../lib/system-overlay/overlay-presets'
import { mergeSystemOverlayUpdateEnvelope } from '../lib/system-overlay/system-overlay-update'

import { featCategorySchema } from '../../vocab/feat'
import { FEAT_CONTENT_TYPE_TERM } from '../../primitives/content/content-type-terms'
import {
  createDraftInputSchema,
  createPublishInputSchema,
} from '../lib/envelope/content-input-schemas'
import { draftAuthoredContentBodySchema } from '../lib/envelope/draft-authored-content'
import { contentBodyBaseSchema, contentMetaSchema } from '../lib/envelope'
import { contentStoredOverlayPatchSchema } from '../lib/system-overlay/patch-document'
import { requirementExpressionSchema } from './requirement-expression'
import { featCreationSchema, featRepeatableConstraintSchema } from './feat-creation'
import { featValidationMessages } from './feat-messages'

// ---------------------------------------------------------------------------
// Feat catalog content. Benefit prose may live in `description` alone or in
// structured `benefit.sections` with an optional custom introduction in
// `description`. Eligibility uses composable RequirementExpression trees.
// ---------------------------------------------------------------------------

export const featRepeatableSchema = z
  .object({
    allowed: z.boolean(),
    /** Rich-text HTML repeat constraints. Only when `allowed` is true. */
    notes: z.string().optional(),
    /** Structured repeat rules enforced at the contracts boundary. */
    constraint: featRepeatableConstraintSchema.optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.allowed && val.notes !== undefined) {
      addCustomRefinementIssue(ctx, featValidationMessages.repeatableNotesOnlyWhenAllowed(), [
        'notes',
      ])
    }
    if (!val.allowed && val.constraint !== undefined) {
      addCustomRefinementIssue(ctx, featValidationMessages.repeatableConstraintOnlyWhenAllowed(), [
        'constraint',
      ])
    }
  })

export type FeatRepeatable = z.infer<typeof featRepeatableSchema>

/** Named sub-benefits (Initiative Proficiency, Ability Score Increase, etc.). */
export const featBenefitSectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
})

export const featBenefitSchema = z.object({
  sections: overlayDeleteIdRows(featBenefitSectionSchema).min(1),
})

export type FeatBenefit = z.infer<typeof featBenefitSchema>

/** The editable shape: what a form authors and what a patch overrides. */
export const featBodySchema = contentBodyBaseSchema.extend({
  category: featCategorySchema,
  prerequisite: requirementExpressionSchema.optional(),
  repeatable: featRepeatableSchema.default({ allowed: false }),
  benefit: featBenefitSchema.optional(),
  /** Builder-active effects for feat configuration and downstream specialist steps. */
  creation: featCreationSchema.optional(),
})

export type FeatBody = z.infer<typeof featBodySchema>

/** Draft save body — untitled name fallback; category optional. */
export const featBodyDraftSchema = draftAuthoredContentBodySchema(
  FEAT_CONTENT_TYPE_TERM.label,
).extend({
  category: featCategorySchema.optional(),
  prerequisite: requirementExpressionSchema.optional(),
  repeatable: featRepeatableSchema.default({ allowed: false }),
  benefit: featBenefitSchema.optional(),
  creation: featCreationSchema.optional(),
})

export type FeatBodyDraft = z.infer<typeof featBodyDraftSchema>

/** Stored shape = ownership envelope + body. */
export const featSchema = contentMetaSchema.extend(featBodySchema.shape)
export type Feat = z.infer<typeof featSchema>

/** Stored draft shape — relaxed body fields for in-progress homebrew. */
export const featDraftStoredSchema = contentMetaSchema.extend(featBodyDraftSchema.shape)
export type FeatDraft = z.infer<typeof featDraftStoredSchema>

export const createFeatInputSchema = createPublishInputSchema(featBodySchema)
export type CreateFeatInput = z.infer<typeof createFeatInputSchema>

export const createFeatDraftInputSchema = createDraftInputSchema(featBodyDraftSchema)
export type CreateFeatDraftInput = z.infer<typeof createFeatDraftInputSchema>

export const updateFeatInputSchema = mergeSystemOverlayUpdateEnvelope(
  createFeatInputSchema.partial(),
)
export type UpdateFeatInput = z.infer<typeof updateFeatInputSchema>

export const updateFeatDraftInputSchema = mergeSystemOverlayUpdateEnvelope(
  createFeatDraftInputSchema.partial(),
)
export type UpdateFeatDraftInput = z.infer<typeof updateFeatDraftInputSchema>

export const featPatchSchema = contentStoredOverlayPatchSchema
export type FeatPatch = z.infer<typeof featPatchSchema>

export * from './feat-benefit-display'
export * from './feat-benefit-section-id'
export * from './feat-creation'
export * from './requirement-expression'
