import { z } from 'zod'
import {
  FEAT_CATEGORY_IDS,
  MAX_CHARACTER_LEVEL,
  addCustomRefinementIssue,
  featValidationMessages,
  fieldValidationMessages,
  slugSchema,
} from '@rpg/contracts'

import { draftOptionalSelect } from '../../lib/forms/validation/draft-form-schema-helpers'
import { createPrerequisiteEditorSchema } from './requirement-editor-form-refine'

export { buildFeatFields } from './feat-form-field-items'

const featBenefitSectionFormSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().optional(),
})

export type FeatBenefitSectionFormValues = z.infer<typeof featBenefitSectionFormSchema>

function refineFeatBenefitSectionsForPublish(
  values: { benefitSections?: FeatBenefitSectionFormValues[] },
  ctx: z.RefinementCtx,
): void {
  if (!values.benefitSections?.length) return
  values.benefitSections.forEach((row, index) => {
    if (!row.name.trim()) {
      addCustomRefinementIssue(ctx, fieldValidationMessages.requiredText({ label: 'Title' }), [
        'benefitSections',
        index,
        'name',
      ])
    }
  })
}

function refineFeatRepeatableNotes(
  values: { repeatableAllowed: boolean; repeatableNotes?: string },
  ctx: z.RefinementCtx,
): void {
  if (!values.repeatableAllowed && values.repeatableNotes?.trim()) {
    addCustomRefinementIssue(ctx, featValidationMessages.repeatableNotesOnlyWhenAllowed(), [
      'repeatableNotes',
    ])
  }
}

export function createFeatFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .object({
      name: z.string().min(1),
      slug: slugSchema.optional(),
      description: z.string().optional(),
      category: z.enum(FEAT_CATEGORY_IDS),
      prerequisiteEditor: createPrerequisiteEditorSchema(maxLevel),
      repeatableAllowed: z.boolean(),
      repeatableNotes: z.string().optional(),
      repeatableConstraintDistinctSpellList: z.boolean().optional(),
      benefitSections: z.array(featBenefitSectionFormSchema).default([]),
    })
    .superRefine((values, ctx) => {
      refineFeatRepeatableNotes(values, ctx)
      refineFeatBenefitSectionsForPublish(values, ctx)
    })
}

export function createFeatDraftFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .object({
      name: z.string(),
      slug: slugSchema.optional(),
      description: z.string().optional(),
      category: draftOptionalSelect(z.enum(FEAT_CATEGORY_IDS)),
      prerequisiteEditor: createPrerequisiteEditorSchema(maxLevel),
      repeatableAllowed: z.boolean(),
      repeatableNotes: z.string().optional(),
      repeatableConstraintDistinctSpellList: z.boolean().optional(),
      benefitSections: z.array(featBenefitSectionFormSchema).default([]),
    })
    .superRefine(refineFeatRepeatableNotes)
}

export const featFormSchema = createFeatFormSchema()
export const featDraftFormSchema = createFeatDraftFormSchema()

export type FeatFormValues = z.infer<typeof featFormSchema>
