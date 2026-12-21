import { createElement } from 'react'
import { formatRequirementExpression, MAX_CHARACTER_LEVEL } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { descriptionField } from '../../lib/forms/fields/content-identity-form-fields'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { RequirementEditor } from '../components/requirement-editor'
import type { PrerequisiteEditorValue } from './requirement-editor-form-schema'
import { requirementEditorToPreviewExpression } from './requirement-editor-form-values'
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
          kind: 'display',
          id: 'prerequisite-preview',
          resolve: {
            dependsOn: ['prerequisiteEditor'],
            contentWhen: (values) => {
              const maxLevel = ctx.campaignRules?.maxCharacterLevel ?? MAX_CHARACTER_LEVEL
              const editor = values.prerequisiteEditor as PrerequisiteEditorValue | undefined
              const expression = requirementEditorToPreviewExpression(editor, maxLevel)
              if (!expression) {
                return {
                  variant: 'rulesPreview' as const,
                  live: 'polite' as const,
                  preview: {
                    content: { kind: 'guidance' as const, message: 'No prerequisites' },
                  },
                }
              }
              return {
                variant: 'rulesPreview' as const,
                live: 'polite' as const,
                preview: {
                  content: {
                    kind: 'metadata' as const,
                    rows: [
                      {
                        id: 'prerequisite',
                        label: 'Prerequisite',
                        primary: formatRequirementExpression(expression),
                      },
                    ],
                  },
                },
              }
            },
          },
        },
        {
          kind: 'slot',
          composition: 'content',
          name: 'prerequisiteEditor',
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
