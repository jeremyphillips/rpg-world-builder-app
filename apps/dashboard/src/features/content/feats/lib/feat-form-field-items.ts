import { createElement } from 'react'
import {
  createFeatBenefitSectionAppendRow,
  formatRequirementExpression,
  FEAT_PART_ENTRIES,
  MAX_CHARACTER_LEVEL,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { descriptionField } from '../../lib/forms/fields/content-identity-form-fields'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { RequirementEditor } from '../components/requirement-editor'
import type { PrerequisiteEditorValue } from './requirement-editor-form-schema'
import { requirementEditorToPreviewExpression } from './requirement-editor-form-values'
import { prerequisiteEditorResolverFields } from './requirement-editor-resolver-fields'
import { featCategoryOptions, visibleWhenRepeatableNotes } from './feat-form-fields.lib'
import type { FeatBenefitSectionFormValues } from './feat-form-fields'

const FEAT_CUSTOM_INTRO_REMOVE_CONFIRM = {
  headline: 'Remove custom introduction?',
  description:
    'This clears the introduction text for this feat. Benefit sections stay as authored.',
  confirmLabel: 'Remove',
} as const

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
    {
      ...descriptionField(ctx),
      label: 'Custom introduction',
      hint: {
        resolve: {
          dependsOn: ['benefitSections'],
          hintWhen: (values) => {
            const sections = values.benefitSections as FeatBenefitSectionFormValues[] | undefined
            if (Array.isArray(sections) && sections.length >= 2) {
              return 'Leave blank to use “You gain the following benefits.” as the introduction.'
            }
            return undefined
          },
        },
      },
      optionalDisclosure: {
        intent: 'add',
        actionSubject: 'custom introduction',
        expandWhenPopulated: true,
        confirmBeforeClear: FEAT_CUSTOM_INTRO_REMOVE_CONFIRM,
      },
    },
    {
      kind: 'array',
      name: 'benefitSections',
      heading: { label: 'Benefits', hint: FEAT_PART_ENTRIES.benefit.description },
      addAction: { label: 'Add benefit', layout: 'inline' },
      appendDefaults: () => createFeatBenefitSectionAppendRow(),
      item: {
        collapsible: true,
        defaultCollapsed: false,
        header: {
          primaryField: 'name',
          fallback: (index) => `Benefit ${index + 1}`,
        },
      },
      fields: [
        {
          type: 'text',
          name: 'name',
          label: 'Title',
          required: true,
        },
        {
          type: 'richtext',
          name: 'description',
          label: 'Description',
          linkable: true,
          internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
          contentTypeOptions: ctx.options?.richTextContentTypeOptions,
        },
      ],
    },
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
          boundNames: ['prerequisiteEditor'],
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
        {
          type: 'switch',
          name: 'repeatableConstraintDistinctSpellList',
          label: 'Distinct spell list constraint',
          visibility: {
            dependsOn: ['repeatableAllowed', 'repeatableConstraintDistinctSpellList'],
            visibleWhen: () => false,
          },
        },
      ],
    },
  ]
}
