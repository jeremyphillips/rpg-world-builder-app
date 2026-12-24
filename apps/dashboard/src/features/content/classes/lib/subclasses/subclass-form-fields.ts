import { contentCampaignAccessPatchSchema, slugSchema } from '@rpg/contracts'
import { z } from 'zod'
import { type FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { formatFeatureRowSummary, subclassFeatureItemFields } from '../class-feature-form-fields'
import {
  createSubclassFeatureRowFormSchema,
  type SubclassFeatureRowRawForm,
  type SubclassFeatureRowForm,
} from '../class-feature-row-form-schema'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../class-feature-form-labels'
import { buildBodyCampaignAccessStagedFieldItems } from '../../../lib/campaign-access/body-campaign-access-form-fields'
import { vocabularyFieldLabel } from '@/features/vocabulary'
import {
  resolveSubclassParentCampaignAccess,
  SUBCLASS_CAMPAIGN_ACCESS_FIELD,
} from './subclass-campaign-access.lib'

export function createSubclassFormSchema() {
  return z.object({
    name: z.string().min(1),
    slug: slugSchema.optional(),
    tagline: z.string().optional(),
    description: z.string().optional(),
    features: z.array(createSubclassFeatureRowFormSchema()),
    campaignAccess: contentCampaignAccessPatchSchema.optional(),
  })
}

export type SubclassFormParsedValues = z.output<ReturnType<typeof createSubclassFormSchema>>
export type SubclassFormRawValues = Omit<SubclassFormParsedValues, 'features'> & {
  features: SubclassFeatureRowRawForm[]
}
export type SubclassFormValues = SubclassFormRawValues

export function buildSubclassFields(
  ctx: ContentFormCtx,
  options?: { defaultFeatureLevel?: number },
): FormItem[] {
  return [
    { type: 'text', name: 'name', label: 'Name', required: true },
    {
      type: 'text',
      name: 'tagline',
      label: 'Tagline',
      hint: 'Short italic lead-in shown under the name',
    },
    {
      type: 'richtext',
      name: 'description',
      label: 'Description',
      linkable: true,
      internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
      contentTypeOptions: ctx.options?.richTextContentTypeOptions,
    },
    {
      kind: 'array',
      name: 'features',
      heading: {
        label: vocabularyFieldLabel(CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN, { plural: true }),
      },
      addAction: { label: 'Add feature' },
      item: {
        collapsible: true,
        header: {
          fallback: (index) => `Feature ${index + 1}`,
          primaryField: 'name',
          summary: (values) => formatFeatureRowSummary(values as SubclassFeatureRowForm),
        },
      },
      fields: subclassFeatureItemFields(ctx, options),
    },
    ...buildBodyCampaignAccessStagedFieldItems({
      targetType: 'subclasses',
      groupId: 'subclass-editor-campaign-access-resolver',
      parentAccess: resolveSubclassParentCampaignAccess(),
      namePrefix: SUBCLASS_CAMPAIGN_ACCESS_FIELD,
    }),
  ]
}
