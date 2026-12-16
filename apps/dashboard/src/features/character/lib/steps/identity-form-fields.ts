import { z } from 'zod'
import type { ReactNode } from 'react'
import {
  CHARACTER_ALIGNMENTS,
  CHARACTER_GENDERS,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  getAlignmentLabel,
  getGenderLabel,
  optionalAlignmentSchema,
  optionalGenderSchema,
} from '@rpg/contracts'
import { CANVAS_SURFACE, toOptions, type FormItem } from '@rpg/ui/form'
import { contentMediaSchema } from '@rpg/contracts'

import { createStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'
import { resolveCharacterNameFieldHeadingHint } from '../naming/character-species-name-generation.lib'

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

const IDENTITY_NARRATIVE_GENERATE_BACKGROUND_HINT =
  'Create aligned traits, ideals, bonds, flaws, and a first-person backstory.' as const

export type BuildIdentityStepFormFieldsInput = {
  buildContext: CharacterBuildContext
  draft: CharacterBuilderDraft
  renderNameField: () => ReactNode
  renderGenerateNarrative: () => ReactNode
  renderDraftSync: () => ReactNode
  renderContinueRegistration: () => ReactNode
  renderMediaManager?: () => ReactNode
}

/** Composes the identity step field list, including optional name generation chrome. */
export function buildIdentityStepFormFields({
  buildContext,
  draft,
  renderNameField,
  renderGenerateNarrative,
  renderDraftSync,
  renderContinueRegistration,
  renderMediaManager,
}: BuildIdentityStepFormFieldsInput): FormItem[] {
  const speciesId = draft.species.speciesId ?? ''
  const nameFieldHint = resolveCharacterNameFieldHeadingHint({ speciesId, context: buildContext })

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
              heading: {
                label: 'Character name',
                ...(nameFieldHint ? { hint: nameFieldHint } : {}),
              },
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
          kind: 'group',
          heading: {
            label: 'Generate a background',
            hint: IDENTITY_NARRATIVE_GENERATE_BACKGROUND_HINT,
          },
          fields: [
            {
              kind: 'slot' as const,
              composition: 'content',
              name: '_identityGenerateNarrative',
              chrome: { variant: 'none' as const },
              render: renderGenerateNarrative,
            },
          ],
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
  buildContext: createStandaloneBuilderContextFixture(),
  draft: createEmptyCharacterBuilderDraft(),
  renderNameField: () => null,
  renderGenerateNarrative: () => null,
  renderDraftSync: () => null,
  renderContinueRegistration: () => null,
})
