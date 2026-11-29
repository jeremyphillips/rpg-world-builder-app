import { createElement } from 'react'
import { MAX_CHARACTER_LEVEL } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { descriptionField } from '../../lib/forms/fields/content-identity-form-fields'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { RequirementEditor } from '../components/requirement-editor'
import { prerequisiteEditorResolverFields } from './requirement-editor-resolver-fields'
import { FEAT_PART_ENTRIES } from '@rpg/contracts'
import { featCategoryOptions, visibleWhenRepeatableNotes } from './feat-form-fields.lib'

export function buildFeatFields(ctx: ContentFormCtx): FormItem[] {
  return [
    {
      type: 'chips',
      name: 'category',
      label: 'Category',
      options: featCategoryOptions,
      multiple: false,
      required: true,
    },
    descriptionField(ctx),
    {
      kind: 'group',
      heading: { label: 'Prerequisites' },
      fields: [
        {
          kind: 'slot',
          name: 'prerequisiteEditor',
          heading: { label: 'Prerequisites' },
          render: () =>
            createElement(RequirementEditor, {
              name: 'prerequisiteEditor',
              maxCharacterLevel: ctx.campaignRules?.maxCharacterLevel ?? MAX_CHARACTER_LEVEL,
            }),
        },
      ],
    },
    {
      kind: 'group',
      visibility: {
        dependsOn: [],
        visibleWhen: () => false,
      },
      fields: prerequisiteEditorResolverFields(),
    },
    {
      kind: 'group',
      fields: [
        {
          type: 'switch',
          name: 'repeatableAllowed',
          label: 'Repeatable',
          hint: FEAT_PART_ENTRIES.repeatable.description,
        },
        {
          type: 'richtext',
          name: 'repeatableNotes',
          label: 'Repeat constraints',
          linkable: true,
          internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
          contentTypeOptions: ctx.options?.richTextContentTypeOptions,
          visibility: visibleWhenRepeatableNotes(),
        },
      ],
    },
  ]
}
