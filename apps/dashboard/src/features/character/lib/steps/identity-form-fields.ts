import { z } from 'zod'
import type { ReactNode } from 'react'
import {
  CHARACTER_ALIGNMENTS,
  CHARACTER_GENDERS,
  characterBuilderValidationMessages,
  formatFieldMessage,
  getAlignmentLabel,
  getGenderLabel,
  optionalAlignmentSchema,
  optionalGenderSchema,
} from '@rpg/contracts'
import { CANVAS_SURFACE, toOptions, type FormItem } from '@rpg/ui/form'
import { contentMediaSchema } from '@rpg/contracts'

const narrativeFormItemSchema = z.object({
  value: z.string(),
})

const narrativeFormSchema = z.object({
  personalityTraits: z.array(narrativeFormItemSchema).default([{ value: '' }]),
  ideals: z.array(narrativeFormItemSchema).default([{ value: '' }]),
  bonds: z.array(narrativeFormItemSchema).default([{ value: '' }]),
  flaws: z.array(narrativeFormItemSchema).default([{ value: '' }]),
  backstory: z.string().optional(),
})

export const identityFormSchema = z.object({
  gender: optionalGenderSchema,
  name: z
    .string()
    .trim()
    .min(1, formatFieldMessage(characterBuilderValidationMessages.nameRequired())),
  narrative: narrativeFormSchema,
  alignment: optionalAlignmentSchema,
  media: contentMediaSchema.optional(),
})

export type IdentityFormValues = z.infer<typeof identityFormSchema>

const ALIGNMENT_LABELS = Object.fromEntries(
  CHARACTER_ALIGNMENTS.map((alignment) => [alignment, getAlignmentLabel(alignment)]),
) as Record<(typeof CHARACTER_ALIGNMENTS)[number], string>

const GENDER_LABELS = Object.fromEntries(
  CHARACTER_GENDERS.map((gender) => [gender, getGenderLabel(gender)]),
) as Record<(typeof CHARACTER_GENDERS)[number], string>

function narrativeArrayField(
  name: 'personalityTraits' | 'ideals' | 'bonds' | 'flaws',
  label: string,
  placeholder: string,
  addActionLabel: string,
  hideItemLabel: boolean = true,
): FormItem {
  return {
    kind: 'array',
    name: `narrative.${name}`,
    heading: { label },
    min: 1,
    density: 'comfortable',
    fields: [
      {
        type: 'text',
        name: 'value',
        label: hideItemLabel ? '' : label,
        placeholder,
        width: 'full',
      },
    ],
    item: {
      variant: 'compact',
      headerVisibility: 'hidden',
      surface: CANVAS_SURFACE,
      header: {
        fallback: (index) => `${label} ${index + 1}`,
      },
    },
    addAction: {
      label: addActionLabel,
      layout: 'inline',
    },
  }
}

export type BuildIdentityStepFormFieldsInput = {
  renderNameField: () => ReactNode
  renderGenerateNarrative: () => ReactNode
  renderDraftSync: () => ReactNode
  renderContinueRegistration: () => ReactNode
  renderMediaManager?: () => ReactNode
}

/** Composes the identity step field list, including optional name generation chrome. */
export function buildIdentityStepFormFields({
  renderNameField,
  renderGenerateNarrative,
  renderDraftSync,
  renderContinueRegistration,
  renderMediaManager,
}: BuildIdentityStepFormFieldsInput): FormItem[] {
  return [
    {
      kind: 'group',
      fieldChrome: { variant: 'none' },
      fields: [
        {
          type: 'chips',
          name: 'gender',
          label: 'Gender',
          multiple: false,
          options: toOptions(CHARACTER_GENDERS, GENDER_LABELS),
          width: 'full',
        },
        ...(renderMediaManager
          ? [
              {
                kind: 'slot',
                composition: 'content',
                name: '_identityMediaManager',
                chrome: { variant: 'none' },
                render: renderMediaManager,
              } as FormItem,
            ]
          : []),
        {
          kind: 'row',
          fields: [
            {
              kind: 'slot',
              composition: 'control',
              name: '_identityNameField',
              boundNames: ['name'],
              heading: { label: 'Character name' },
              required: true,
              chrome: { variant: 'none' },
              width: 'full',
              render: renderNameField,
            },
          ],
        },
        {
          type: 'chips',
          name: 'alignment',
          label: 'Alignment',
          multiple: false,
          options: toOptions(CHARACTER_ALIGNMENTS, ALIGNMENT_LABELS),
          width: 'full',
        },
      ],
    },
    {
      kind: 'group',
      label: 'Narrative',
      fieldChrome: { variant: 'none' },
      fields: [
        {
          kind: 'slot' as const,
          composition: 'content',
          name: '_identityGenerateNarrative',
          chrome: { variant: 'none' as const },
          render: renderGenerateNarrative,
        },
        narrativeArrayField(
          'personalityTraits',
          'Personality traits',
          'Describe a distinctive habit or mannerism.',
          'Add trait',
        ),
        narrativeArrayField(
          'ideals',
          'Ideals',
          'What principle drives your character?',
          'Add ideal',
        ),
        narrativeArrayField(
          'bonds',
          'Bonds',
          'Who or what does your character care about?',
          'Add bond',
        ),
        narrativeArrayField('flaws', 'Flaws', 'What weakness complicates their life?', 'Add flaw'),
        {
          type: 'richtext',
          name: 'narrative.backstory',
          label: 'Backstory',
        },
      ],
    },
    {
      kind: 'slot' as const,
      composition: 'effect',
      name: '_identityContinueRegistration',
      chrome: { variant: 'none' as const },
      render: renderContinueRegistration,
    },
    {
      kind: 'slot' as const,
      composition: 'effect',
      name: '_identityDraftSync',
      chrome: { variant: 'none' as const },
      render: renderDraftSync,
    },
  ]
}

export const identityFormFields: FormItem[] = buildIdentityStepFormFields({
  renderNameField: () => null,
  renderGenerateNarrative: () => null,
  renderDraftSync: () => null,
  renderContinueRegistration: () => null,
})
