import { z } from 'zod'
import { type FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import {
  HERITAGE_GROUP_DESCRIPTION,
  HERITAGE_GROUP_LEGEND,
  HERITAGE_NAME_HINT,
} from './species-heritage-form-labels'
import { MAX_CHARACTER_LEVEL } from '@rpg/contracts'

import { heritageOptionRowObjectSchema, refinePublishedTraitRow } from './species-trait-form-schema'

export function createHeritageOptionRowDraftFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return heritageOptionRowObjectSchema(maxLevel)
}

export function createHeritageOptionRowFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return createHeritageOptionRowDraftFormSchema(maxLevel).superRefine(refinePublishedTraitRow)
}

export const heritageOptionRowDraftFormSchema = createHeritageOptionRowDraftFormSchema()
export const heritageOptionRowFormSchema = createHeritageOptionRowFormSchema()

export type HeritageOptionRowForm = z.infer<typeof heritageOptionRowFormSchema>

export function createHeritageFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z.object({
    id: z.string().min(1).optional(),
    name: z.string().min(1),
    description: z.string().optional(),
    choose: z.coerce.number().int().min(1).default(1),
    options: z.array(createHeritageOptionRowFormSchema(maxLevel)).min(1),
  })
}

export const heritageFormSchema = createHeritageFormSchema()

/** Draft heritage form — options and grants may be incomplete while authoring. */
export function createHeritageDraftFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z.object({
    id: z.string().min(1).optional(),
    name: z.string(),
    description: z.string().optional(),
    choose: z.coerce.number().int().min(1).default(1),
    options: z.array(createHeritageOptionRowDraftFormSchema(maxLevel)).default([]),
  })
}

export const heritageDraftFormSchema = createHeritageDraftFormSchema()

export type HeritageForm = z.infer<typeof heritageFormSchema>

export function heritageScalarFields(ctx: ContentFormCtx): FormItem[] {
  return [
    {
      kind: 'group',
      heading: { label: HERITAGE_GROUP_LEGEND, hint: HERITAGE_GROUP_DESCRIPTION },
      fields: [
        {
          kind: 'row',
          align: 'start',
          fields: [
            {
              type: 'text',
              name: 'name',
              label: 'Name',
              required: true,
              hint: { text: HERITAGE_NAME_HINT, position: 'below-control' },
              width: '1/2',
            },
            {
              type: 'richtext',
              name: 'description',
              label: 'Description',
              linkable: true,
              internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
              contentTypeOptions: ctx.options?.richTextContentTypeOptions,
              width: '1/2',
            },
          ],
        },
      ],
    },
  ]
}
