import { z } from 'zod'
import {
  FEAT_CATEGORY_IDS,
  MAX_CHARACTER_LEVEL,
  addCustomRefinementIssue,
  featValidationMessages,
  slugSchema,
} from '@rpg/contracts'

import { draftOptionalSelect } from '../../lib/forms/validation/draft-form-schema-helpers'
import { createPrerequisiteEditorSchema } from './requirement-editor-form-refine'

export { buildFeatFields } from './feat-form-field-items'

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
    })
    .superRefine((values, ctx) => {
      if (!values.repeatableAllowed && values.repeatableNotes?.trim()) {
        addCustomRefinementIssue(ctx, featValidationMessages.repeatableNotesOnlyWhenAllowed(), [
          'repeatableNotes',
        ])
      }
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
    })
    .superRefine((values, ctx) => {
      if (!values.repeatableAllowed && values.repeatableNotes?.trim()) {
        addCustomRefinementIssue(ctx, featValidationMessages.repeatableNotesOnlyWhenAllowed(), [
          'repeatableNotes',
        ])
      }
    })
}

export const featFormSchema = createFeatFormSchema()
export const featDraftFormSchema = createFeatDraftFormSchema()

export type FeatFormValues = z.infer<typeof featFormSchema>
