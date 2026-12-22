import { beforeAll, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'

import { Form } from '../shells/form.client'
import type { FieldOption, FormItem, SelectFieldOptionListItem } from '../field-config'
import { resolveChoiceFieldRecommendation } from './resolve-choice-field-recommendation.lib'
import type { FieldChoiceRecommendation } from './choice-recommendation.types'
import { selectRowRecommendedMarkerLabel } from './choice-recommendation-copy.lib'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

function isFieldOption(option: SelectFieldOptionListItem): option is FieldOption {
  return 'value' in option
}

const humanoidOptions = [
  { value: 'tiny', label: 'Tiny' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
]

const humanoidChoice: FieldChoiceRecommendation = {
  kind: 'choice',
  source: { kind: 'for', label: 'Humanoid' },
  values: ['small', 'medium'],
}

const markerLabel = selectRowRecommendedMarkerLabel()

describe.each([
  {
    label: 'select',
    fieldType: 'select' as const,
    closedPlaceholderIntent: undefined,
    emptyValue: undefined as string | undefined,
    populatedValue: 'large' as string | undefined,
  },
  {
    label: 'chips',
    fieldType: 'chips' as const,
    closedPlaceholderIntent: undefined,
    emptyValue: [] as string[],
    populatedValue: ['large'] as string[],
  },
])(
  'resolveChoiceFieldRecommendation ($label)',
  ({ fieldType, closedPlaceholderIntent, emptyValue, populatedValue }) => {
    it('projects summary text while selection is empty', () => {
      const resolved = resolveChoiceFieldRecommendation({
        config: { closedPlaceholderIntent },
        fieldType,
        options: humanoidOptions,
        value: emptyValue,
        choice: humanoidChoice,
      })

      expect(resolved.layout).toEqual({
        kind: 'summary',
        text: 'Recommended for Humanoid — Small or Medium',
      })
    })

    it('suppresses summary when selection is populated', () => {
      const resolved = resolveChoiceFieldRecommendation({
        config: { closedPlaceholderIntent },
        fieldType,
        options: humanoidOptions,
        value: populatedValue,
        choice: humanoidChoice,
      })

      expect(resolved.layout).toBeNull()
      expect(resolved.options.every((option) => option.trailing === undefined)).toBe(true)
    })

    it('marks eligible rows with the Recommended trailing label on select', () => {
      if (fieldType !== 'select') return

      const resolved = resolveChoiceFieldRecommendation({
        config: {},
        fieldType,
        options: humanoidOptions,
        value: undefined,
        choice: humanoidChoice,
      })

      const selectOptions = resolved.selectOptions?.filter(isFieldOption)
      const small = selectOptions?.find((option) => option.value === 'small')
      const medium = selectOptions?.find((option) => option.value === 'medium')
      const large = selectOptions?.find((option) => option.value === 'large')

      expect(small?.trailing).toEqual({ text: markerLabel, variant: 'quiet' })
      expect(medium?.trailing).toEqual({ text: markerLabel, variant: 'quiet' })
      expect(large?.trailing).toBeUndefined()
    })

    it('omits summary and markers when every selectable option is recommended', () => {
      const onlyRecommended = [
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
      ]
      const resolved = resolveChoiceFieldRecommendation({
        config: {},
        fieldType,
        options: onlyRecommended,
        value: emptyValue,
        choice: humanoidChoice,
      })

      expect(resolved.layout).toBeNull()
      expect(resolved.options.every((option) => option.trailing === undefined)).toBe(true)
    })
  },
)

describe('resolveChoiceFieldRecommendation (combobox)', () => {
  const languageOptions = [
    { value: 'draconic', label: 'Draconic' },
    { value: 'common', label: 'Common' },
  ]

  it('annotates eligible popup rows with Recommended for {type}', () => {
    const resolved = resolveChoiceFieldRecommendation({
      config: { closedPlaceholderIntent: 'add' },
      fieldType: 'combobox',
      options: languageOptions,
      value: [],
      choice: {
        kind: 'choice',
        source: { kind: 'for', label: 'Dragon' },
        values: ['draconic'],
      },
    })

    const draconic = resolved.options.find((option) => option.value === 'draconic')
    const common = resolved.options.find((option) => option.value === 'common')

    expect(draconic?.description).toBe('Recommended for Dragon')
    expect(common?.description).toBeUndefined()
  })

  it('suppresses popup annotations when the collection has selections', () => {
    const resolved = resolveChoiceFieldRecommendation({
      config: { closedPlaceholderIntent: 'add' },
      fieldType: 'combobox',
      options: languageOptions,
      value: ['common'],
      choice: {
        kind: 'choice',
        source: { kind: 'for', label: 'Dragon' },
        values: ['draconic'],
      },
    })

    expect(resolved.layout).toBeNull()
    expect(resolved.options.every((option) => option.description === undefined)).toBe(true)
  })
})

describe('Form choice recommendations', () => {
  const schema = z.object({
    alignment: z.string().optional(),
    sizes: z.array(z.string()).optional(),
    languages: z.array(z.string()).optional(),
  })

  const fields: FormItem[] = [
    {
      type: 'select',
      name: 'alignment',
      label: 'Alignment',
      options: [
        { value: 'le', label: 'Lawful Evil' },
        { value: 'ne', label: 'Neutral Evil' },
        { value: 'unaligned', label: 'Unaligned' },
      ],
      choiceRecommendation: {
        kind: 'choice',
        source: { kind: 'for', label: 'Undead' },
        values: ['le', 'ne'],
      },
    },
    {
      type: 'chips',
      name: 'sizes',
      label: 'Sizes',
      options: humanoidOptions,
      choiceRecommendation: humanoidChoice,
    },
    {
      type: 'combobox',
      name: 'languages',
      label: 'Languages',
      closedPlaceholderIntent: 'add',
      noun: { singular: 'language', plural: 'languages' },
      options: [
        { value: 'draconic', label: 'Draconic' },
        { value: 'common', label: 'Common' },
      ],
      choiceRecommendation: {
        kind: 'choice',
        source: { kind: 'for', label: 'Dragon' },
        values: ['draconic'],
      },
      choiceRecommendationActionBuilder: (projection) => ({
        sourceLabel: 'Recommended for Dragon',
        items: projection.eligible.map((entry) => ({
          id: entry.id,
          label: entry.label,
          action: {
            label: 'Add',
            ariaLabel: `Add ${entry.label}`,
            onClick: () => undefined,
          },
        })),
      }),
    },
  ]

  it('renders summary copy on select and chips fields', () => {
    render(<Form schema={schema} fields={fields} defaultValues={{}} onSubmit={() => undefined} />)

    expect(
      screen.getByText('Recommended for Undead — Lawful Evil or Neutral Evil'),
    ).toBeInTheDocument()
    expect(screen.getByText('Recommended for Humanoid — Small or Medium')).toBeInTheDocument()
    expect(screen.getByText('Recommended for Dragon')).toBeInTheDocument()
  })

  it('shows combobox popup annotation from the unified description channel', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ languages: [] }}
        onSubmit={() => undefined}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Languages' }))

    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getByText('Recommended for Dragon')).toBeInTheDocument()
  })
})
