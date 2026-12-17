import { action } from 'storybook/actions'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { z } from 'zod'
import { addCustomRefinementIssue } from '@rpg/contracts'

import { Form } from '../shells/form.client'
import type { FormItem } from '../field-config'
import { CardFooter } from '../../components/card/card'
import { SubmitButton } from '../../components/button/submit-button'
import {
  ExamplesUnlabeledInlineHarness,
  MovementChromeStabilityHarness,
} from './array-field-chrome-stability.harness.client'

// ── Flat array story ─────────────────────────────────────────────────────────

const traitSchema = z.object({
  name: z.string().min(1, 'Trait name is required'),
  description: z.string(),
})

const flatSchema = z.object({
  speciesName: z.string().min(1, 'Required'),
  traits: z.array(traitSchema),
})

type FlatValues = z.infer<typeof flatSchema>

const flatFields: FormItem[] = [
  { type: 'text', name: 'speciesName', label: 'Species name', required: true },
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    fields: [
      { type: 'text', name: 'name', label: 'Trait name', required: true },
      { type: 'textarea', name: 'description', label: 'Description', rows: 2 },
    ],
    addAction: { label: 'Add trait' },
    item: {
      header: {
        fallback: (index) => `Trait ${index + 1}`,
        primaryField: 'name',
      },
    },
  },
]

const meta = {
  title: 'Forms/ArrayField',
  component: Form<FlatValues>,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Form<FlatValues>>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A form with a flat repeatable array of trait objects. Use the "Add trait"
 * button to append items; each item shows a drag handle (when reorderable) and remove control.
 */
export const FlatArray: Story = {
  args: {
    schema: flatSchema,
    fields: flatFields,
    onSubmit: action('submit'),
    className: 'max-w-lg',
    footer: (
      <CardFooter className="justify-end px-0">
        <SubmitButton>Save species</SubmitButton>
      </CardFooter>
    ),
  },
}

// ── Conditional item field story ─────────────────────────────────────────────

const grantSchema = z.object({
  type: z.enum(['resistance', 'sense']),
  value: z.string().optional(),
  range: z.number().optional(),
})

const conditionalSchema = z.object({
  grants: z.array(grantSchema),
})

type ConditionalValues = z.infer<typeof conditionalSchema>

const conditionalFields: FormItem[] = [
  {
    kind: 'array',
    name: 'grants',
    heading: { label: 'Grants' },
    fields: [
      {
        type: 'select',
        name: 'type',
        label: 'Grant type',
        options: [
          { value: 'resistance', label: 'Resistance' },
          { value: 'sense', label: 'Sense' },
        ],
        required: true,
      },
      {
        type: 'text',
        name: 'value',
        label: 'Damage type',
        placeholder: 'e.g. fire',
        visibility: {
          dependsOn: ['type'],
          visibleWhen: (v) => v.type === 'resistance',
        },
      },
      {
        type: 'inputUnit',
        name: 'range',
        label: 'Range',
        unit: 'ft.',
        min: 0,
        visibility: {
          dependsOn: ['type'],
          visibleWhen: (v) => v.type === 'sense',
        },
      },
    ],
    addAction: { label: 'Add grant' },
    item: {
      header: {
        fallback: (index) => `Grant ${index + 1}`,
        primary: (values) => {
          const type = values.type as string | undefined
          return type ? `${type.charAt(0).toUpperCase()}${type.slice(1)}` : undefined
        },
      },
    },
  },
]

/**
 * An array where each item has a type discriminator that controls which sibling
 * fields render. Choosing "Resistance" shows a damage-type text field; choosing
 * "Sense" shows a range input with a fixed ft. unit label. This exercises the
 * `ConditionalField` logic.
 */
export const ConditionalItemFields: StoryObj<Meta<object>> = {
  render: () => (
    <Form<ConditionalValues>
      schema={conditionalSchema}
      fields={conditionalFields}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

// ── Bounded array (min / max) story ──────────────────────────────────────────

const boundedSchema = z.object({
  tags: z
    .array(z.object({ label: z.string().min(1, 'Required') }))
    .min(1)
    .max(3),
})

type BoundedValues = z.infer<typeof boundedSchema>

const boundedFields: FormItem[] = [
  {
    kind: 'array',
    name: 'tags',
    heading: { label: 'Tags' },
    fields: [{ type: 'text', name: 'label', label: 'Tag', required: true }],
    addAction: { label: 'Add tag' },
    min: 1,
    max: 3,
  },
]

/**
 * Demonstrates `min` and `max` constraints. Removing the last item shows empty-state
 * guidance while schema validation enforces `min`; the Add button disappears at `max`.
 * Grip/actions stay vertically centered in the shared anatomy grid cell.
 */
export const BoundedArray: StoryObj<Meta<object>> = {
  render: () => (
    <Form<BoundedValues>
      schema={boundedSchema}
      fields={boundedFields}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

// ── Item chrome stories ──────────────────────────────────────────────────────

const compactRowSchema = z.object({
  grants: z.array(z.object({ grantType: z.string(), detail: z.string().optional() })),
})

type CompactRowValues = z.infer<typeof compactRowSchema>

const compactRowFields: FormItem[] = [
  {
    kind: 'array',
    name: 'grants',
    heading: { label: 'Grants' },
    item: {
      variant: 'compact',
      header: { fallback: (i) => `Grant ${i + 1}`, srOnly: true },
    },
    fields: [
      {
        kind: 'row',
        fields: [
          { type: 'text', name: 'grantType', label: 'Type', required: true },
          { type: 'text', name: 'detail', label: 'Detail' },
        ],
      },
    ],
    addAction: { label: 'Add grant' },
  },
]

/** Compact inline row — grip, fields, and trash on one line; no collapse caret. */
export const CompactRow: StoryObj<Meta<object>> = {
  render: () => (
    <Form<CompactRowValues>
      schema={compactRowSchema}
      fields={compactRowFields}
      defaultValues={{ grants: [{ grantType: 'senses', detail: 'Darkvision 60 ft.' }] }}
      onSubmit={action('submit')}
      className="max-w-xl"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

const detailedCollapsibleSchema = z.object({
  traits: z.array(traitSchema),
})

type DetailedCollapsibleValues = z.infer<typeof detailedCollapsibleSchema>

const detailedCollapsibleFields: FormItem[] = [
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    item: {
      variant: 'detailed',
      collapsible: true,
      header: {
        fallback: (i) => `Trait ${i + 1}`,
        primaryField: 'name',
        summary: (values) => (values.description as string) || 'No description',
      },
    },
    fields: [
      { type: 'text', name: 'name', label: 'Trait name', required: true },
      { type: 'textarea', name: 'description', label: 'Description', rows: 2 },
    ],
    addAction: { label: 'Add trait' },
  },
]

/** Detailed items with collapse caret — body hides while values stay registered. */
export const DetailedCollapsible: StoryObj<Meta<object>> = {
  render: () => (
    <Form<DetailedCollapsibleValues>
      schema={detailedCollapsibleSchema}
      fields={detailedCollapsibleFields}
      defaultValues={{
        traits: [
          { name: 'Darkvision', description: 'See in dim light within 60 feet.' },
          { name: 'Keen Senses', description: 'Advantage on Perception checks.' },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

const nestedCompactSchema = z.object({
  packages: z.array(
    z.object({
      label: z.string(),
      items: z.array(z.object({ name: z.string() })).optional(),
    }),
  ),
})

type NestedCompactValues = z.infer<typeof nestedCompactSchema>

const nestedCompactFields: FormItem[] = [
  {
    kind: 'array',
    name: 'packages',
    heading: { label: 'Equipment packages' },
    item: {
      variant: 'detailed',
      collapsible: true,
      header: {
        fallback: (i) => `Package ${i + 1}`,
        primaryField: 'label',
      },
    },
    fields: [
      { type: 'text', name: 'label', label: 'Package label', required: true },
      {
        kind: 'array',
        name: 'items',
        heading: { label: 'Items' },
        fields: [{ type: 'text', name: 'name', label: 'Item name', required: true }],
        addAction: { label: 'Add item' },
        item: { header: { fallback: (i) => `Item ${i + 1}`, primaryField: 'name' } },
      },
    ],
    addAction: { label: 'Add package' },
  },
]

/** Nested arrays inside detailed items render as compact rows without per-item collapse. */
export const NestedCompact: StoryObj<Meta<object>> = {
  render: () => (
    <Form<NestedCompactValues>
      schema={nestedCompactSchema}
      fields={nestedCompactFields}
      defaultValues={{
        packages: [
          {
            label: 'Explorer pack',
            items: [{ name: 'Bedroll' }, { name: 'Rations (5 days)' }],
          },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

const dragReorderSchema = z.object({
  steps: z.array(z.object({ instruction: z.string().min(1) })),
})

type DragReorderValues = z.infer<typeof dragReorderSchema>

const dragReorderFields: FormItem[] = [
  {
    kind: 'array',
    name: 'steps',
    heading: { label: 'Steps' },
    item: {
      variant: 'detailed',
      header: {
        fallback: (i) => `Step ${i + 1}`,
        primaryField: 'instruction',
      },
    },
    fields: [{ type: 'text', name: 'instruction', label: 'Instruction', required: true }],
    addAction: { label: 'Add step' },
  },
]

/** Multiple items show drag handles — grip-only reorder via @dnd-kit. */
export const DragReorder: StoryObj<Meta<object>> = {
  render: () => (
    <Form<DragReorderValues>
      schema={dragReorderSchema}
      fields={dragReorderFields}
      defaultValues={{
        steps: [
          { instruction: 'Roll initiative' },
          { instruction: 'Take turns in order' },
          { instruction: 'End combat when foes flee' },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save</SubmitButton>
        </CardFooter>
      }
    />
  ),
}

// ── Presentation matrix (semantic rows) ─────────────────────────────────────

const presentationRowSchema = z.object({
  rows: z.array(z.object({ value: z.string(), detail: z.string().optional() })),
})

type PresentationRowValues = z.infer<typeof presentationRowSchema>

const presentationMatrixBaseItem = {
  variant: 'compact' as const,
  headerVisibility: 'hidden' as const,
  reorder: 'dragHandle' as const,
  header: { fallback: (index: number) => `Row ${index + 1}` },
}

function presentationMatrixFields(name: string, fields: FormItem[], label = 'Rows'): FormItem[] {
  return [
    {
      kind: 'array',
      name,
      label,
      min: 1,
      addAction: { label: 'Add row', layout: 'inline', size: 'sm' },
      item: presentationMatrixBaseItem,
      fields,
    },
  ]
}

const presentationMatrixDefaultValues: PresentationRowValues = {
  rows: [{ value: 'Sample', detail: 'Detail' }],
}

/** Semantic matrix — flat / no header / inline / bare text. */
export const PresentationMatrixFlatInlineBareText: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Flat inline bare text',
  render: () => (
    <Form<PresentationRowValues>
      schema={presentationRowSchema}
      fields={presentationMatrixFields('rows', [
        { type: 'text', name: 'value', label: 'Value', required: true, width: 'full' },
      ])}
      defaultValues={presentationMatrixDefaultValues}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

/** Semantic matrix — flat / no header / inline / row → text. */
export const PresentationMatrixFlatInlineRowWrap: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Flat inline row wrap',
  render: () => (
    <Form<PresentationRowValues>
      schema={presentationRowSchema}
      fields={presentationMatrixFields('rows', [
        {
          kind: 'row',
          fields: [{ type: 'text', name: 'value', label: 'Value', required: true, width: 'full' }],
        },
      ])}
      defaultValues={presentationMatrixDefaultValues}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

const presentationMovementSchema = z.object({
  rows: z.array(z.object({ mode: z.string(), feet: z.coerce.number() })),
})

type PresentationMovementValues = z.infer<typeof presentationMovementSchema>

/** Semantic matrix — flat / no header / inline / inlineSentence. */
export const PresentationMatrixFlatInlineSentence: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Flat inline sentence',
  render: () => (
    <Form<PresentationMovementValues>
      schema={presentationMovementSchema}
      fields={presentationMatrixFields('rows', [
        {
          type: 'inlineSentence',
          name: 'movementRow',
          label: 'Movement',
          labelVisibility: 'srOnly',
          segments: [
            {
              kind: 'select',
              name: 'mode',
              options: [
                { value: 'walk', label: 'Walk' },
                { value: 'fly', label: 'Fly' },
              ],
              defaultValue: 'walk',
              width: 'lg',
            },
            {
              kind: 'select',
              name: 'feet',
              options: [
                { value: '30', label: '30' },
                { value: '60', label: '60' },
              ],
              defaultValue: '30',
              width: 'sm',
            },
            { kind: 'text', value: 'ft', tone: 'label' },
          ],
        },
      ])}
      defaultValues={{ rows: [{ mode: 'walk', feet: 30 }] }}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

/** Semantic matrix — flat / no header / stacked / two top-level fields. */
export const PresentationMatrixFlatStackedTwoFields: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Flat stacked two fields',
  render: () => (
    <Form<PresentationRowValues>
      schema={presentationRowSchema}
      fields={presentationMatrixFields('rows', [
        { type: 'text', name: 'value', label: 'Value', required: true },
        { type: 'text', name: 'detail', label: 'Detail' },
      ])}
      defaultValues={presentationMatrixDefaultValues}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

/** Semantic matrix — flat / visible header / stacked / primaryField. */
export const PresentationMatrixFlatWithHeader: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Flat with header',
  render: () => (
    <Form<PresentationRowValues>
      schema={presentationRowSchema}
      fields={[
        {
          kind: 'array',
          name: 'rows',
          heading: { label: 'Entries' },
          addAction: { label: 'Add entry' },
          item: {
            variant: 'compact',
            header: {
              fallback: (index) => `Entry ${index + 1}`,
              primaryField: 'value',
            },
          },
          fields: [
            { type: 'text', name: 'value', label: 'Value', required: true },
            { type: 'text', name: 'detail', label: 'Detail' },
          ],
        },
      ]}
      defaultValues={presentationMatrixDefaultValues}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

/** Semantic matrix — collapsible / stacked / detailed disclosure. */
export const PresentationMatrixDisclosureStacked: StoryObj<Meta<object>> = {
  name: 'Presentation Matrix / Disclosure stacked',
  render: () => (
    <Form<PresentationRowValues>
      schema={presentationRowSchema}
      fields={[
        {
          kind: 'array',
          name: 'rows',
          heading: { label: 'Traits' },
          addAction: { label: 'Add trait' },
          item: {
            collapsible: true,
            header: {
              fallback: (index) => `Trait ${index + 1}`,
              primaryField: 'value',
            },
          },
          fields: [
            { type: 'text', name: 'value', label: 'Trait name', required: true },
            { type: 'textarea', name: 'detail', label: 'Description', rows: 2 },
          ],
        },
      ]}
      defaultValues={presentationMatrixDefaultValues}
      onSubmit={action('submit')}
      className="max-w-lg"
    />
  ),
}

// ── Compact inline chrome regression stories ─────────────────────────────────

/**
 * Species movement shape — step through speed validation growth; grip/delete stay
 * control-track anchored on the shared anatomy grid.
 */
export const MovementChromeStabilitySequence: StoryObj<Meta<object>> = {
  name: 'Regression / Movement chrome stability',
  render: () => <MovementChromeStabilityHarness />,
}

/** Examples-like unlabeled single-input compact inline row — valid baseline. */
export const ExamplesUnlabeledInlineRow: StoryObj<Meta<object>> = {
  name: 'Regression / Examples unlabeled inline row',
  render: () => <ExamplesUnlabeledInlineHarness />,
}

// ── Array validation issue chrome stories ────────────────────────────────────

const issueTraitSchema = z.object({
  traits: z.array(traitSchema),
})

const rowIssueTraitSchema = issueTraitSchema.superRefine((_values, ctx) => {
  addCustomRefinementIssue(ctx, 'Review this trait before saving', ['traits', 0])
})

const nestedIssueSchema = z.object({
  packages: z.array(
    z.object({
      label: z.string(),
      items: z.array(z.object({ name: z.string().min(1, 'Item name is required') })),
    }),
  ),
})

const validationTraitFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Trait name', required: true },
  { type: 'textarea', name: 'description', label: 'Description', rows: 2 },
]

const validationIssueFields: FormItem[] = [
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    item: {
      variant: 'detailed',
      collapsible: true,
      header: {
        fallback: (i) => `Trait ${i + 1}`,
        primaryField: 'name',
      },
    },
    fields: validationTraitFields,
    addAction: { label: 'Add trait' },
  },
]

/** Failed submit expands the first invalid collapsed row and shows badge + legend issue chrome. */
export const FirstSubmitIssueNavigation: StoryObj<Meta<object>> = {
  render: () => (
    <Form<z.infer<typeof issueTraitSchema>>
      id="array-validation-navigation"
      schema={issueTraitSchema}
      fields={validationIssueFields}
      defaultValues={{
        traits: [
          { name: '', description: '' },
          { name: 'Keen Senses', description: 'Advantage on Perception checks.' },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save traits</SubmitButton>
        </CardFooter>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Save traits' }))
    await expect(canvas.findByRole('button', { name: /1 issue in Traits/ })).resolves.toBeVisible()
    await expect(canvas.findByRole('button', { name: /1 issue in 1 row/ })).resolves.toBeVisible()
  },
}

/** Row-level issues render a summary in the expanded detailed row header. */
export const ExpandedRowIssueSummary: StoryObj<Meta<object>> = {
  render: () => (
    <Form<z.infer<typeof rowIssueTraitSchema>>
      id="array-validation-summary"
      schema={rowIssueTraitSchema}
      fields={validationIssueFields}
      defaultValues={{
        traits: [
          { name: 'Darkvision', description: 'See in dim light within 60 feet.' },
          { name: 'Keen Senses', description: 'Advantage on Perception checks.' },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save traits</SubmitButton>
        </CardFooter>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Save traits' }))
    await expect(canvas.findByText('Review this trait before saving')).resolves.toBeVisible()
  },
}

/** Nested field errors roll up to the detailed parent row badge in v1. */
export const NestedErrorRollup: StoryObj<Meta<object>> = {
  render: () => (
    <Form<z.infer<typeof nestedIssueSchema>>
      id="array-validation-nested-rollup"
      schema={nestedIssueSchema}
      fields={nestedCompactFields}
      defaultValues={{
        packages: [
          {
            label: 'Explorer pack',
            items: [{ name: '' }],
          },
        ],
      }}
      onSubmit={action('submit')}
      className="max-w-lg"
      footer={
        <CardFooter className="justify-end px-0">
          <SubmitButton>Save package</SubmitButton>
        </CardFooter>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Save package' }))
    await expect(
      canvas.findByRole('button', { name: /1 issue in Equipment packages/ }),
    ).resolves.toBeVisible()
  },
}
