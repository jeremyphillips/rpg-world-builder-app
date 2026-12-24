import * as React from 'react'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UseFormReturn } from 'react-hook-form'
import { FormProvider, useController, useForm } from 'react-hook-form'
import axe from 'axe-core'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { z } from 'zod'
import { addCustomRefinementIssue } from '@rpg/contracts'

import { CANVAS_SURFACE } from '../../components/surface/surface.variants'
import { fieldAnatomyStackVariants } from '../../components/field/anatomy/field.variants'
import { Form } from '../shells/form.client'
import { DEFAULT_FORM_DENSITY } from '../form-density'
import { ArrayFormItemSection } from '../renderers/array/array-form-item-section.client'
import type { FormItem } from '../field-config'
import { readArrayItemCollapseOverrides } from '../config/array/array-item-collapse-storage.lib'
import { submitAndExpectPayload } from '../test-utils'
import { collapsibleListItemHeaderVerticalPaddingVariants } from '../../components/list/collapsible-list-item/collapsible-list-item.variants'
import {
  movementChromeStabilityFields,
  movementChromeStabilitySchema,
  type MovementChromeStabilityValues,
} from './array-field-chrome-stability.harness.client'

function arrayItemListContainer(fieldset: HTMLElement): HTMLElement {
  for (const child of fieldset.children) {
    if (!(child instanceof HTMLElement)) continue
    if (child.tagName === 'LEGEND') continue
    if (child.classList.contains('ui-field-group__heading')) continue
    return child
  }
  throw new Error('array item list container not found')
}

function sectionVisibleTitle(fieldset: HTMLElement, label: string | RegExp): HTMLElement {
  return within(fieldset).getByText(label, { selector: '[aria-hidden="true"]' })
}

// ── Schema ──────────────────────────────────────────────────────────────────

const traitSchema = z.object({
  name: z.string().min(1, 'Trait name is required'),
  description: z.string(),
})

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  traits: z.array(traitSchema).min(0),
})

function RegisterRowsDomainIdSlot({ name }: { name: string }) {
  useController({ name: name as 'rows.0.id' })
  return null
}

const rowIssueSchema = z.object({ traits: z.array(traitSchema) }).superRefine((_values, ctx) => {
  addCustomRefinementIssue(ctx, 'Review this trait before saving', ['traits', 0])
})

type Values = z.infer<typeof schema>

// ── Field configs ────────────────────────────────────────────────────────────

const traitFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Trait name', required: true },
  { type: 'textarea', name: 'description', label: 'Description' },
]

const collapsibleTraitFields: FormItem[] = [
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    item: {
      variant: 'detailed',
      collapsible: true,
      header: {
        fallback: (index) => `Trait ${index + 1}`,
        primaryField: 'name',
        summary: (values) => (values.description as string) || 'No description',
      },
    },
    fields: traitFields,
    addAction: { label: 'Add trait' },
  },
]

const collapsibleTraitFieldsSimpleHeader: FormItem[] = [
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    item: {
      variant: 'detailed',
      collapsible: true,
      header: {
        fallback: (index) => `Trait ${index + 1}`,
        primaryField: 'name',
      },
    },
    fields: traitFields,
    addAction: { label: 'Add trait' },
  },
]

const fields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name', required: true },
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    fields: traitFields,
    addAction: { label: 'Add trait' },
  },
]

function renderForm(onSubmit: (values: Values) => void = vi.fn()) {
  return render(
    <Form<Values>
      schema={schema}
      fields={fields}
      onSubmit={onSubmit}
      footer={<button type="submit">Save</button>}
    />,
  )
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('ArrayFieldRenderer', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('checks bindings separately in each instantiated structured detail array row', () => {
    function Fixture({ slot }: { slot?: 'duplicate' | 'undeclared' }) {
      const form = useForm({
        defaultValues: {
          traits: [{ name: 'First' }, { name: 'Second' }],
          enforce: false,
        },
      })
      return (
        <FormProvider {...form}>
          <button type="button" onClick={() => form.setValue('enforce', true)}>
            Activate slot
          </button>
          <ArrayFormItemSection
            item={{
              kind: 'array',
              name: 'traits',
              fields: [
                ...traitFields,
                ...(slot
                  ? [
                      {
                        kind: 'slot' as const,
                        composition: 'effect' as const,
                        name: 'duplicate',
                        boundNames: slot === 'duplicate' ? ['name'] : undefined,
                        visibility: {
                          dependsOn: ['name', '../../enforce'],
                          visibleWhen: (values: Record<string, unknown>) =>
                            values.name === 'Second' && values['../../enforce'] === true,
                        },
                        render: () => null,
                      },
                    ]
                  : []),
              ],
            }}
            parentContext={{
              density: DEFAULT_FORM_DENSITY,
              depth: 0,
              namedGroupDepth: 0,
              enforceUniqueFieldBindings: true,
            }}
            idPrefix="traits"
            depth={0}
          />
        </FormProvider>
      )
    }

    const fixture = render(<Fixture slot="duplicate" />)
    expect(screen.getByDisplayValue('First')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Second')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Activate slot' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This section could not be loaded. Refresh and try again.',
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('Editor configuration conflict')
    expect(screen.queryByDisplayValue('Second')).not.toBeInTheDocument()
    fixture.unmount()
    render(<Fixture slot="undeclared" />)
    fireEvent.click(screen.getByRole('button', { name: 'Activate slot' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This section could not be loaded. Refresh and try again.',
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('Editor configuration conflict')
  })

  it('disables fields selected at runtime in a disabled array', () => {
    function Fixture() {
      const form = useForm({ defaultValues: { traits: [{ name: 'Existing' }] } })
      return (
        <FormProvider {...form}>
          <ArrayFormItemSection
            item={{
              kind: 'array',
              name: 'traits',
              disabled: true,
              addAction: { label: 'Add trait' },
              fields: [],
              item: {
                renderRowVariantFields: true,
                resolveFields: () => [{ type: 'text', name: 'name', label: 'Trait name' }],
              },
            }}
            parentContext={{ density: DEFAULT_FORM_DENSITY, depth: 0, namedGroupDepth: 0 }}
            idPrefix="traits"
            depth={0}
          />
        </FormProvider>
      )
    }

    render(<Fixture />)
    expect(screen.getByRole('textbox', { name: 'Trait name' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add trait' })).toBeDisabled()
  })

  it('wraps a top-level array fieldset in one shared field container', () => {
    const { container } = renderForm()

    const fieldset = screen.getByRole('group', { name: /Traits/ })
    const shell = fieldset.closest('.bg-field-container')
    expect(shell).toBeInstanceOf(HTMLElement)
    expect(shell).toContainElement(fieldset)
    expect(fieldset).toHaveClass('ui-field-anatomy', 'ui-field-anatomy--md')
    expect(shell).toContainElement(sectionVisibleTitle(fieldset, /Traits/))
    expect(shell).toContainElement(screen.getByRole('button', { name: 'Add trait' }))
    expect(container.querySelectorAll('.bg-field-container')).toHaveLength(2)
  })

  it('opts out of the shared array container with fieldChrome none', () => {
    const unboxedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fieldChrome: { variant: 'none' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    const { container } = render(
      <Form<Values>
        schema={schema}
        fields={unboxedFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(container.querySelector('.bg-field-container')).toBeNull()
    expect(screen.getByRole('group', { name: /Traits/ })).toBeInTheDocument()
  })

  it('renders the add button, legend, and empty state for an empty array', () => {
    renderForm()
    expect(screen.getByRole('group', { name: /Traits/ })).toBeInTheDocument()
    const fieldset = screen.getByRole('group', { name: /Traits/ })
    const legend = fieldset.querySelector('legend')
    expect(legend).toHaveClass('sr-only')
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'md' }).split(/\s+/))
    expect(screen.getByText('Traits', { selector: '[aria-hidden="true"]' })).toHaveClass(
      'ui-field-label',
      'ui-field-label--copy',
    )
    expect(screen.getByText('Traits', { selector: '[aria-hidden="true"]' })).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )
    expect(legend).not.toHaveClass('text-field-array-legend')
    expect(legend).not.toHaveClass('ui-field-legend')
    expect(arrayItemListContainer(fieldset)).toContainElement(screen.getByText('No trait added.'))
    expect(screen.getByRole('button', { name: 'Add trait' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add trait' })).toHaveClass('ui-button--md')
    expect(screen.queryByLabelText('Trait name')).not.toBeInTheDocument()
  })

  it('omits the empty panel when emptyState is none', () => {
    render(
      <Form<Values>
        schema={schema}
        fields={[
          {
            kind: 'array',
            name: 'traits',
            heading: { label: 'Traits' },
            emptyState: 'none',
            fields: traitFields,
            addAction: { label: 'Add trait' },
          },
        ]}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.queryByText('No trait added.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add trait' })).toBeInTheDocument()
    const fieldset = screen.getByRole('group', { name: /Traits/ })
    expect(fieldset.querySelector(':scope .flex.flex-col.gap-1\\.5')).toBeNull()
  })

  it('omits fieldset anatomy stack for sr-only labels without visible header chrome', () => {
    render(
      <Form<Values>
        schema={schema}
        fields={[
          {
            kind: 'array',
            name: 'traits',
            heading: { label: 'Traits', labelVisibility: 'srOnly' },
            fields: traitFields,
            addAction: { label: 'Add trait' },
          },
        ]}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const fieldset = screen.getByRole('group', { name: /Traits/ })
    expect(fieldset.querySelector('legend.sr-only')).toHaveTextContent('Traits')
    expect(fieldset).not.toHaveClass('gap-y-1', 'gap-y-1.5', 'ui-field-anatomy')
  })

  it('omits section bottom margin and empty legends for nested arrays in dependent stacks', async () => {
    const user = userEvent.setup()
    const nestedSchema = z.object({
      enabled: z.boolean(),
      caps: z.array(z.object({ classId: z.string() })),
    })

    const nestedFields: FormItem[] = [
      {
        kind: 'dependent',
        controller: {
          type: 'switch',
          name: 'enabled',
          label: 'Class-specific limits',
          defaultValue: true,
        },

        dependents: {
          fields: [
            {
              kind: 'array',
              name: 'caps',
              addAction: { label: 'Add class limit' },
              fields: [{ type: 'text', name: 'classId', label: 'Class' }],
            },
          ],
        },
      },
    ]

    render(
      <Form<z.infer<typeof nestedSchema>>
        schema={nestedSchema}
        fields={nestedFields}
        defaultValues={{ enabled: true, caps: [] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Add class limit' })
    const fieldset = addButton.closest('fieldset')
    expect(fieldset).not.toBeNull()
    expect(fieldset).not.toHaveClass('mb-8')
    expect(fieldset?.querySelector('legend')).toBeNull()

    await user.click(addButton)
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Class' })).toBeInTheDocument())

    const itemShell = screen.getByRole('group', { name: /Item #1/ })
    expect(itemShell).toHaveClass('bg-surface-faint')
    const nest = addButton.closest('[data-field-dependent-nest]')
    expect(nest).toHaveClass('ui-field-dependent-nest')
    expect(nest).toContainElement(itemShell)
  })

  it('applies item surface override on array item shells', async () => {
    const user = userEvent.setup()
    const raisedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        item: { surface: { elevation: 'raised' } },
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={raisedFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const itemShell = screen.getByRole('group', { name: 'Trait #1' })
    expect(itemShell).toHaveClass('bg-card')
    expect(itemShell).toHaveClass('shadow-surface-raised')
    expect(itemShell).not.toHaveClass('bg-surface-subtle')
  })

  it('applies canvas surface override on flat array item shells', async () => {
    const user = userEvent.setup()
    const canvasFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        item: { surface: CANVAS_SURFACE, variant: 'compact', headerVisibility: 'hidden' },
        fields: traitFields,
        addAction: { label: 'Add trait', layout: 'inline' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={canvasFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const itemShell = screen.getByRole('group', { name: 'Traits · Trait #1' })
    expect(itemShell).toHaveClass('bg-background')
    expect(itemShell).not.toHaveClass('bg-surface-subtle')
  })

  it('defaults the add control to the outline button variant', () => {
    renderForm()

    const addButton = screen.getByRole('button', { name: 'Add trait' })
    expect(addButton).toHaveClass('ui-button--outline')
    expect(addButton).not.toHaveClass('bg-primary')
    expect(addButton).not.toHaveClass('bg-secondary')
  })

  it('renders array heading hints beside inline add actions', () => {
    const inlineFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Grants', hint: 'Add the mechanical effects this feature provides.' },
        fields: traitFields,
        addAction: { label: 'Add grant', layout: 'inline' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={inlineFields}
        defaultValues={{ name: 'Hero', traits: [{ name: 'Darkvision', description: '' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const fieldset = screen.getByRole('group', { name: /^Grants/ })
    const legend = fieldset.querySelector('legend')
    const addButton = screen.getByRole('button', { name: 'Add grant' })
    const hint = screen.getByText('Add the mechanical effects this feature provides.')

    expect(legend).toHaveTextContent('Grants')
    expect(legend).not.toContainElement(hint)
    expect(legend).not.toContainElement(addButton)
    expect(fieldset).toHaveAccessibleName(/Grants/)
    expect(fieldset).not.toHaveAccessibleName(/mechanical effects/)
    expect(fieldset).not.toHaveAccessibleName(/Add grant/)
    expect(fieldset).toHaveAttribute('aria-describedby', hint.id)
    const traitNameDescribedBy =
      screen.getByRole('textbox', { name: 'Trait name' }).getAttribute('aria-describedby') ?? ''
    expect(traitNameDescribedBy).not.toContain(hint.id)
    expect(addButton.closest('.ui-form-heading-row__actions')).toBeTruthy()
    expect(fieldset).toContainElement(addButton)
    expect(screen.getByText('Grants', { selector: '[aria-hidden="true"]' })).toBeInTheDocument()
  })

  it('renders inline add actions in the legend row with a leading plus icon', () => {
    const inlineFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Movement' },
        fields: traitFields,
        addAction: { label: 'Add speed', layout: 'inline' },
      },
    ]

    const { container } = render(
      <Form<Values>
        schema={schema}
        fields={inlineFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const fieldset = container.querySelector('fieldset')!
    const legend = fieldset.querySelector('legend')
    const addButton = screen.getByRole('button', { name: 'Add speed' })

    expect(legend).toHaveTextContent('Movement')
    expect(legend).not.toContainElement(addButton)
    expect(screen.getByText('Movement', { selector: '[aria-hidden="true"]' })).toBeInTheDocument()
    expect(addButton.closest('.ui-form-heading-row__actions')).toBeTruthy()
    expect(addButton).toHaveClass('ui-button--text', 'ui-button--xs')
    expect(addButton).not.toHaveClass(
      'text-action-standalone',
      'text-foreground',
      'font-body-emphasis',
    )
    expect(addButton).not.toHaveClass('ui-button--outline', 'hover:bg-accent')
    expect(addButton.querySelector('svg')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Add speed' })).toHaveLength(1)
  })

  it('keeps stacked add actions below the item list with action-owned spacing', () => {
    renderForm()

    const fieldset = screen.getByRole('group', { name: /Traits/i })
    const addButton = screen.getByRole('button', { name: 'Add trait' })
    const legend = fieldset.querySelector('legend')

    expect(legend).not.toContainElement(addButton)
    expect(addButton.closest('.mt-1')).toBeTruthy()
    expect(addButton.querySelector('svg')).toBeTruthy()
  })

  it('omits the stacked add wrapper when addAction is false', () => {
    const noBuiltinAddFields: FormItem[] = [
      { type: 'text', name: 'name', label: 'Name', required: true },
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: false,
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={noBuiltinAddFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const fieldset = screen.getByRole('group', { name: /Traits/i })
    expect(fieldset.querySelector('.mt-1')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add trait' })).toBeNull()
  })

  it('omits the add icon when showAddIcon is false', () => {
    const noIconFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Choose preset', icon: false },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={noIconFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Choose preset' })
    expect(addButton.querySelector('svg')).toBeNull()
  })

  it('applies addActionSize on the add control', () => {
    const sizedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait', size: 'sm' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={sizedFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Add trait' })
    expect(addButton).toHaveClass('ui-button--sm')
  })

  it('applies addActionVariant on the add control', () => {
    const secondaryFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait', variant: 'secondary' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={secondaryFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Add trait' })
    expect(addButton).toHaveClass('ui-button--secondary')
    expect(addButton).not.toHaveClass('ui-button--outline')
  })

  it('applies addActionVariant on addActionMenu dropdown triggers', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(z.object({ grantType: z.string().optional() })),
    })

    const addActionMenuFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        addAction: {
          label: 'Add grant',
          variant: 'primary',
          menu: {
            searchNoun: { singular: 'grant', plural: 'grants' },
            groups: [{ id: 'traits', label: 'Traits' }],
            items: [
              {
                id: 'movement-bonus',
                label: 'Movement bonus',
                groupId: 'traits',
                appendDefaults: { grantType: 'movement-bonus' },
              },
            ],
          },
        },
        fields: [{ type: 'text', name: 'grantType', label: 'Grant type' }],
      },
    ]

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={addActionMenuFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Add grant' })
    expect(addButton).toHaveClass('ui-button--primary')
    expect(addButton).not.toHaveClass('ui-button--outline')

    await user.click(addButton)
    expect(screen.getByRole('menuitem', { name: 'Movement bonus' })).toBeInTheDocument()
  })

  it('defaults flat array item shells to the subtle content plane', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const itemShell = screen.getByRole('group', { name: 'Trait #1' })
    expect(itemShell).toHaveClass('ui-collapsible-list-item', 'ui-border--default')
    expect(itemShell).not.toHaveClass('bg-card')
    expect(itemShell).not.toHaveClass('shadow-surface-raised')

    const body = itemShell.querySelector('[id$="-body"]')
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).not.toHaveClass('bg-background', 'border-t')
  })

  it('uses tighter disclosure gaps between collapsible array items', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    expect(screen.getAllByRole('group', { name: /^Trait \d+$/ })).toHaveLength(2)
  })

  it('uses 12px disclosure gaps for comfortable collapsible arrays', async () => {
    const user = userEvent.setup()
    const comfortableCollapsibleFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        density: 'comfortable',
        item: {
          variant: 'detailed',
          collapsible: true,
          header: {
            fallback: (index) => `Trait ${index + 1}`,
            primaryField: 'name',
          },
        },
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={comfortableCollapsibleFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    expect(screen.getAllByRole('group', { name: /^Trait \d+$/ })).toHaveLength(2)
  })

  it('uses gap-6 between comfortable-density array items while keeping gap-6 inside item bodies', async () => {
    const user = userEvent.setup()
    const comfortableFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        density: 'comfortable',
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={comfortableFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const item = screen.getByRole('group', { name: 'Trait #1' })
    expect(within(item).getByRole('textbox', { name: 'Trait name' })).toBeInTheDocument()
  })

  it('adds an item when the add button is clicked', async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveClass('ui-field-control--md')
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(screen.getByRole('textbox', { name: 'Trait name' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Trait name' })).toHaveClass('ui-field-control--sm')
    expect(screen.getByRole('group', { name: 'Trait #1' })).toHaveClass(
      'ui-collapsible-list-item',
      'ui-border--default',
    )
  })

  it('removes an item when the remove button is clicked', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(screen.getByRole('textbox', { name: 'Trait name' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove Traits · Trait #1' }))
    expect(screen.queryByRole('textbox', { name: 'Trait name' })).not.toBeInTheDocument()
  })

  it('submits array values correctly', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    renderForm(onSubmit)
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Elf')
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')
    await submitAndExpectPayload(user, onSubmit, {
      name: 'Elf',
      traits: [{ name: 'Darkvision', description: '' }],
    })
  })

  it('validates required fields inside an array item', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Elf')
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Trait name is required')).toBeInTheDocument()
  })

  it('keeps the add button visible and disabled when resolveCanAppend reports saturation', async () => {
    const saturatedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'modes',
        heading: { label: 'Modes' },
        fields: [{ type: 'select', name: 'mode', label: 'Mode', options: [] }],
        addAction: { label: 'Add mode' },
        resolveCanAppend: (items) =>
          (items as { mode: string }[]).filter((row) => row.mode).length >= 2
            ? { enabled: false, reason: 'All modes have been added.' }
            : { enabled: true },
      },
    ]
    const saturatedSchema = z.object({ modes: z.array(z.object({ mode: z.string() })) })

    render(
      <Form
        schema={saturatedSchema}
        fields={saturatedFields}
        defaultValues={{ modes: [{ mode: 'walk' }, { mode: 'fly' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const addButton = screen.getByRole('button', { name: 'Add mode' })
    expect(addButton).toBeDisabled()
    expect(addButton).toHaveAttribute('title', 'All modes have been added.')
  })

  it('keeps the add button visible and disabled when max is reached', async () => {
    const user = userEvent.setup()
    const maxFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        max: 1,
      },
    ]
    const maxSchema = z.object({ traits: z.array(traitSchema) })
    render(
      <Form
        schema={maxSchema}
        fields={maxFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    const addButton = screen.getByRole('button', { name: 'Add trait' })
    expect(addButton).toBeDisabled()
    expect(addButton).toHaveAttribute('title', 'Add up to 1 items.')
  })

  it('allows removing the last item and shows neutral empty-state copy only', async () => {
    const user = userEvent.setup()
    const minFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        min: 1,
      },
    ]
    const minSchema = z.object({ traits: z.array(traitSchema).min(1) })
    render(
      <Form
        schema={minSchema}
        fields={minFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    const removeButton = screen.getByRole('button', { name: 'Remove Traits · Trait #1' })
    expect(removeButton).toBeEnabled()
    await user.click(removeButton)

    expect(screen.getByText('No trait added.')).toBeInTheDocument()
    expect(screen.queryByText(/Add at least one trait/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Trait name')).not.toBeInTheDocument()
  })

  it('shows container validation error and legend issue link after failed submit on empty min arrays', async () => {
    const user = userEvent.setup()
    const minFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        min: 1,
      },
    ]
    const minSchema = z.object({ traits: z.array(traitSchema).min(1) })
    render(
      <Form
        schema={minSchema}
        fields={minFields}
        defaultValues={{ traits: [] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByText('No trait added.')).toBeInTheDocument()
    expect(screen.getByText('Add at least one trait.')).toBeInTheDocument()
    const issueLink = screen.getByRole('button', { name: /Review 1 issue in Traits/i })
    expect(issueLink).toBeInTheDocument()

    const fieldset = screen.getByRole('group', { name: /^Traits$/ })
    const legend = fieldset.querySelector('legend')
    expect(legend).toBeTruthy()
    expect(legend).not.toContainElement(issueLink)
    expect(fieldset).toHaveAccessibleName('Traits')
    expect(fieldset).not.toHaveAccessibleName(/Review/)
    expect(issueLink.closest('[data-field-legend-label-chrome]')).toBeTruthy()
  })

  it('preserves domain row id on submit when array keyName is not id', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const rowSchema = z.object({
      id: z.string(),
      label: z.string().min(1),
    })
    const domainIdSchema = z.object({ rows: z.array(rowSchema).min(1) })
    function RegisterDomainRowId() {
      return <RegisterRowsDomainIdSlot name="rows.0.id" />
    }
    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'effect',
        name: '_registerRowId',
        render: () => <RegisterDomainRowId />,
      },
      {
        kind: 'array',
        name: 'rows',
        heading: { label: 'Rows' },
        keyName: '_fieldArrayKey',
        fields: [{ type: 'text', name: 'label', label: 'Label', required: true }],
        addAction: { label: 'Add row' },
        appendDefaults: () => ({ id: 'omt_new', label: 'Beta' }),
      },
    ]
    render(
      <Form
        schema={domainIdSchema}
        fields={fields}
        defaultValues={{ rows: [{ id: 'omt_existing', label: 'Alpha' }] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      rows: [{ id: 'omt_existing', label: 'Alpha' }],
    })
  })

  it('shows required marker on array legend when min is at least one', async () => {
    render(
      <Form
        schema={z.object({ traits: z.array(traitSchema).min(1) })}
        fields={[
          {
            kind: 'array',
            name: 'traits',
            heading: { label: 'Traits' },
            fields: traitFields,
            addAction: { label: 'Add trait' },
            min: 1,
          },
        ]}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByText('*', { selector: 'legend *' })).toBeInTheDocument()
  })

  it('shows empty-state primary copy without validation error on initial empty arrays', () => {
    render(
      <Form
        schema={z.object({ traits: z.array(traitSchema) })}
        fields={[
          {
            kind: 'array',
            name: 'traits',
            heading: { label: 'Traits' },
            fields: traitFields,
            addAction: { label: 'Add trait' },
            min: 1,
          },
        ]}
        defaultValues={{ traits: [] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByText('No trait added.')).toBeInTheDocument()
    expect(screen.queryByText(/Add at least one trait/i)).not.toBeInTheDocument()
  })

  it('omits the default remove button when hideItemRemove is true', async () => {
    const user = userEvent.setup()
    const hiddenRemoveFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        item: { removable: false },
      },
    ]
    render(
      <Form
        schema={schema}
        fields={hiddenRemoveFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(screen.queryByRole('button', { name: /Remove Traits/i })).not.toBeInTheDocument()
  })

  it('renders itemRemoveSlot in the header actions rail instead of the default remove button', async () => {
    const user = userEvent.setup()
    const customRemoveFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        item: {
          removeSlot: {
            name: '_customTraitRemove',
            render: () => <button type="button">Custom remove</button>,
          },
        },
      },
    ]
    render(
      <Form
        schema={schema}
        fields={customRemoveFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    expect(screen.queryByRole('button', { name: /Remove Traits/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Custom remove' })).toBeInTheDocument()
  })

  it('renders beforeRemove immediately before the default remove button', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        fields: traitFields,
        addAction: { label: 'Add trait' },
        item: {
          beforeRemove: {
            name: 'replaceTrait',
            render: () => <button type="button">Change trait</button>,
          },
        },
      },
    ]
    render(
      <Form
        schema={schema}
        fields={fields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    const change = screen.getByRole('button', { name: 'Change trait' })
    const remove = screen.getByRole('button', { name: /Remove Traits/i })
    expect(change.compareDocumentPosition(remove) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('hides nested arrays when item-scoped visibility is false', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(
        z.object({
          grantType: z.string(),
          detail: z.string().optional(),
          entries: z.array(z.object({ spell: z.string() })).optional(),
        }),
      ),
    })

    const grantFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        addAction: { label: 'Add grant' },
        fields: [
          {
            type: 'text',
            name: 'grantType',
            label: 'Grant type',
            required: true,
          },
          {
            type: 'text',
            name: 'detail',
            label: 'Sense detail',
            visibility: {
              dependsOn: ['grantType'],
              visibleWhen: (v) => v.grantType === 'senses',
            },
          },
          {
            kind: 'array',
            name: 'entries',
            heading: { label: 'Spell entries' },
            addAction: { label: 'Add entry' },
            visibility: {
              dependsOn: ['grantType'],
              visibleWhen: (v) => v.grantType === 'spells',
            },
            fields: [{ type: 'text', name: 'spell', label: 'Spell', required: true }],
          },
        ],
      },
    ]

    render(
      <Form
        schema={grantSchema}
        fields={grantFields}
        defaultValues={{ grants: [{ grantType: 'senses' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Sense detail' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add entry' })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('textbox', { name: 'Grant type' }))
    await user.type(screen.getByRole('textbox', { name: 'Grant type' }), 'spells')

    expect(screen.queryByLabelText('Sense detail')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add entry' })).toBeInTheDocument()
  })

  it('supports item-scoped conditional visibility', async () => {
    const user = userEvent.setup()
    const conditionalSchema = z.object({
      entries: z.array(z.object({ enabled: z.boolean(), detail: z.string().optional() })),
    })

    const conditionalFields: FormItem[] = [
      {
        kind: 'array',
        name: 'entries',
        heading: { label: 'Entries' },
        fields: [
          { type: 'switch', name: 'enabled', label: 'Enabled' },
          {
            type: 'text',
            name: 'detail',
            label: 'Detail',
            visibility: {
              dependsOn: ['enabled'],
              visibleWhen: (v) => v.enabled === true,
            },
          },
        ],
        addAction: { label: 'Add entry' },
      },
    ]

    render(
      <Form
        schema={conditionalSchema}
        fields={conditionalFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add entry' }))
    // Detail should be hidden while switch is off
    expect(screen.queryByLabelText('Detail')).not.toBeInTheDocument()

    // Turn on the switch to reveal the conditional field
    await user.click(screen.getByRole('switch', { name: 'Enabled' }))
    expect(screen.getByRole('textbox', { name: 'Detail' })).toBeInTheDocument()
  })

  itAxe('has no axe violations with a populated array', async () => {
    const user = userEvent.setup()
    const { container } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await expectNoAxeViolations(container)
  })

  itAxe('has no axe violations on an empty array', async () => {
    const { container } = renderForm()
    await expectNoAxeViolations(container)
  })

  it('does not duplicate landmarks for nested arrays inside multiple items', async () => {
    const user = userEvent.setup()
    const nestedSchema = z.object({
      items: z.array(
        z.object({
          name: z.string(),
          tags: z.array(z.object({ label: z.string() })).optional(),
        }),
      ),
    })

    const nestedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'items',
        heading: { label: 'Items' },
        addAction: { label: 'Add item' },
        fields: [
          { type: 'text', name: 'name', label: 'Name' },
          {
            kind: 'array',
            name: 'tags',
            heading: { label: 'Tags' },
            addAction: { label: 'Add tag' },
            fields: [{ type: 'text', name: 'label', label: 'Label' }],
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={nestedSchema}
        fields={nestedFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add item' }))
    await user.click(screen.getByRole('button', { name: 'Add item' }))

    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(results.violations.filter((violation) => violation.id === 'landmark-unique')).toEqual([])
  })

  it('hides drag handles when reorder is false', async () => {
    const user = userEvent.setup()
    const noReorderFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        item: { reorder: false },
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={noReorderFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    expect(screen.queryByRole('button', { name: /Drag to reorder Traits/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Remove Traits · Trait #/ })).toHaveLength(2)
    expect(screen.getByRole('group', { name: 'Trait #1' })).toHaveClass('ui-collapsible-list-item')
    expect(screen.getByRole('group', { name: 'Trait #1' })).not.toHaveClass('pl-10')
  })

  it('bleeds detailed collapsible item bodies to the shell edge via CollapsibleListItem', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const itemShell = screen.getByRole('group', { name: 'Trait 1' })
    expect(itemShell).toHaveClass('ui-collapsible-list-item', 'ui-collapsible-list-item--caret')
    expect(itemShell).not.toHaveClass('ui-collapsible-list-item--flat')
    const body = itemShell.querySelector('[id$="-body"]')
    expect(body).not.toBeNull()
    expect(body).toHaveClass('ui-collapsible-list-item__body')
    expect(body).not.toHaveClass('bg-background', '-ml-2', '-mr-3')
    expect(body).not.toHaveClass('ui-collapsible-list-item__summary')
  })

  it('omits collapsible list item body chrome when no item fields are visible', () => {
    const mixedSchema = z.object({
      rows: z.array(
        z.object({
          title: z.string(),
          showDetail: z.boolean(),
          detail: z.string().optional(),
        }),
      ),
    })

    const mixedFields: FormItem[] = [
      {
        kind: 'array',
        name: 'rows',
        heading: { label: 'Rows' },
        addAction: { label: 'Add row' },
        item: {
          reorder: false,
          variant: 'detailed',
          header: {
            fallback: (index) => `Row ${index + 1}`,
            primary: (values) => values.title as string,
          },
        },
        fields: [
          {
            type: 'text',
            name: 'detail',
            label: 'Detail',
            visibility: {
              dependsOn: ['showDetail'],
              visibleWhen: (values) => values.showDetail === true,
            },
          },
        ],
      },
    ]

    render(
      <Form
        schema={mixedSchema}
        fields={mixedFields}
        defaultValues={{
          rows: [
            { title: 'Summary only', showDetail: false },
            { title: 'With body', showDetail: true, detail: 'Has detail' },
          ],
        }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const summaryOnlyShell = document.querySelector('[data-array-item-prefix="rows.0"]')
    expect(summaryOnlyShell).not.toBeNull()
    expect(summaryOnlyShell?.querySelector('[id$="-body"]')).toBeNull()

    const populatedShell = document.querySelector('[data-array-item-prefix="rows.1"]')
    expect(populatedShell).not.toBeNull()
    expect(populatedShell?.querySelector('[id$="-body"]')).not.toBeNull()
  })

  it('omits body chrome when row-wrapped fields are hidden by container visibility', () => {
    const requirementFields: FormItem[] = [
      {
        kind: 'row',
        visibility: {
          dependsOn: ['kind'],
          visibleWhen: (values) => values.kind === 'size',
        },
        fields: [
          { type: 'select', name: 'bound', label: 'Size', options: [] },
          { type: 'select', name: 'comparison', label: 'Limit', options: [] },
        ],
      },
    ]

    const requirementArray = (
      resolveCollapsible: (values: Record<string, unknown>) => boolean,
    ): FormItem => ({
      kind: 'array',
      name: 'requirements',
      heading: { label: 'Requirements' },
      addAction: { label: 'Add a requirement' },
      item: {
        reorder: false,
        variant: 'detailed',
        collapsible: true,
        resolveCollapsible,
        header: {
          fallback: (index) => `Requirement ${index + 1}`,
          primary: (values) => String(values.kind ?? ''),
        },
      },
      fields: requirementFields,
    })

    const schema = z.object({
      requirements: z.array(
        z.object({
          kind: z.string(),
          comparison: z.string().optional(),
        }),
      ),
    })

    const willingView = render(
      <Form
        schema={schema}
        fields={[requirementArray(() => false)]}
        defaultValues={{ requirements: [{ kind: 'willing' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(
      willingView.container
        .querySelector('[data-array-item-prefix="requirements.0"]')
        ?.querySelector('[id$="-body"]'),
    ).toBeNull()
    willingView.unmount()
  })

  it('keeps summary titles on the caret column when the list mixes expandable rows', () => {
    const requirementFields: FormItem[] = [
      {
        kind: 'row',
        visibility: {
          dependsOn: ['kind'],
          visibleWhen: (values) => values.kind === 'size',
        },
        fields: [{ type: 'select', name: 'bound', label: 'Size', options: [] }],
      },
    ]

    render(
      <Form
        schema={z.object({
          requirements: z.array(z.object({ kind: z.string(), bound: z.string().optional() })),
        })}
        fields={[
          {
            kind: 'array',
            name: 'requirements',
            heading: { label: 'Requirements' },
            addAction: { label: 'Add a requirement' },
            item: {
              reorder: false,
              collapsible: true,
              resolveCollapsible: (_values: Record<string, unknown>, index: number) => index === 1,
              header: {
                fallback: (index) => `Requirement ${index + 1}`,
                primary: (_values, index) => (index === 1 ? 'Creature size' : 'You can see it'),
              },
            },
            fields: requirementFields,
          },
        ]}
        defaultValues={{
          requirements: [{ kind: 'sight' }, { kind: 'size' }],
        }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const summaryTitle = screen.getByText('You can see it').closest('[id$="-title"]')
    const summaryColumn = summaryTitle?.previousElementSibling
    expect(
      screen.queryByRole('button', { name: /^(Expand|Collapse) Requirements · You can see it$/ }),
    ).not.toBeInTheDocument()
    expect(summaryColumn).toHaveAttribute('aria-hidden', 'true')
    expect(summaryColumn).toHaveClass('ui-collapsible-list-item__chrome')
    expect(
      screen.getByRole('button', { name: /^(Expand|Collapse) Requirements · Creature size$/ }),
    ).toBeInTheDocument()
  })

  it('stacks summary subheadlines with a 2px gap below the title row', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'See in the dark')

    const itemShell = screen.getByRole('group', { name: /Darkvision/ })
    const headerRow = itemShell.firstElementChild as HTMLElement
    const headerStack = headerRow.firstElementChild as HTMLElement
    const summary = screen.getByText('See in the dark', { selector: 'p' })

    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
    expect(headerStack).toHaveClass('gap-0.5')
    expect(headerStack).toContainElement(summary)
  })

  it('keeps header rhythm invariant when a summarized item is collapsed', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')

    const collapseTrigger = screen.getByRole('button', { name: /Collapse .*Darkvision/ })
    await user.click(collapseTrigger)

    const itemShell = screen.getByRole('group', { name: /Darkvision/ })
    const headerRow = itemShell.firstElementChild as HTMLElement
    expect(headerRow).toHaveClass(
      collapsibleListItemHeaderVerticalPaddingVariants({ density: 'compact' }),
    )
  })

  it('shows item summaries while expanded and collapsed', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'See in the dark')

    expect(screen.getByText('See in the dark', { selector: 'p' })).toBeInTheDocument()

    const collapseTrigger = screen.getByRole('button', { name: /Collapse .*Darkvision/ })
    await user.click(collapseTrigger)

    expect(screen.getByText('See in the dark', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Trait name', hidden: true })).not.toBeVisible()
  })

  it('starts with a single collapsible item expanded', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')

    expect(screen.getByRole('button', { name: /Collapse .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('starts with two collapsible items collapsed by default', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    expect(screen.getAllByRole('button', { name: /Expand .*Trait/ })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /Collapse .*Trait/ })).not.toBeInTheDocument()
  })

  it('persists a manually closed sole item across remount when uiStateKey is set', async () => {
    const user = userEvent.setup()
    const uiStateKey = 'collapse-test-form'
    const defaultValues: Values = {
      name: 'Species',
      traits: [{ name: 'Darkvision', description: 'See in the dark' }],
    }

    const first = render(
      <Form<Values>
        uiStateKey={uiStateKey}
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={defaultValues}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Collapse .*Darkvision/ }))
    expect(readArrayItemCollapseOverrides(uiStateKey, 'traits')).toEqual({
      'index:0': 'closed',
    })

    first.unmount()

    render(
      <Form<Values>
        uiStateKey={uiStateKey}
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={defaultValues}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByRole('button', { name: /Expand .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('persists a manually opened item among many across remount when uiStateKey is set', async () => {
    const user = userEvent.setup()
    const uiStateKey = 'collapse-test-form-many'
    const defaultValues: Values = {
      name: 'Species',
      traits: [
        { name: 'Darkvision', description: '' },
        { name: 'Keen Senses', description: '' },
      ],
    }

    const first = render(
      <Form<Values>
        uiStateKey={uiStateKey}
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={defaultValues}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Expand .*Darkvision/ }))
    expect(readArrayItemCollapseOverrides(uiStateKey, 'traits')).toEqual({
      'index:0': 'open',
    })

    first.unmount()

    render(
      <Form<Values>
        uiStateKey={uiStateKey}
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={defaultValues}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByRole('button', { name: /Collapse .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('button', { name: /Expand .*Keen Senses/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('collapses detailed items while preserving field values', async () => {
    const user = userEvent.setup()

    render(
      <Form<Values>
        schema={schema}
        fields={collapsibleTraitFieldsSimpleHeader}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))
    await user.type(screen.getByRole('textbox', { name: 'Trait name' }), 'Darkvision')

    const collapseTrigger = screen.getByRole('button', { name: /Collapse .*Darkvision/ })
    expect(collapseTrigger).toHaveAttribute('aria-expanded', 'true')
    await user.click(collapseTrigger)
    expect(collapseTrigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('textbox', { name: 'Trait name', hidden: true })).not.toBeVisible()

    await user.click(screen.getByRole('button', { name: /Expand .*Darkvision/ }))
    expect(screen.getByRole('textbox', { name: 'Trait name' })).toHaveValue('Darkvision')
  })

  it('embeds compact stacked item actions in the flatNoHeader row grid', async () => {
    const user = userEvent.setup()
    const compactFields: FormItem[] = [
      {
        kind: 'array',
        name: 'traits',
        heading: { label: 'Traits' },
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Trait ${index + 1}`, srOnly: true },
        },
        fields: traitFields,
        addAction: { label: 'Add trait' },
      },
    ]

    render(
      <Form<Values>
        schema={schema}
        fields={compactFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add trait' }))

    const item = screen.getByRole('group', { name: 'Traits · Trait 1' })
    const actionsRail = within(item).getByRole('group', { name: 'Item actions' })
    const removeButton = screen.getByRole('button', { name: 'Remove Traits · Trait 1' })

    expect(item).toContainElement(actionsRail)
    expect(actionsRail).toContainElement(removeButton)
    expect(document.querySelector('[data-array-item-flat-no-header]')).toHaveAttribute(
      'data-array-item-content-layout',
      'stacked',
    )
    expect(document.querySelector('[data-compact-inline-row]')).toBeInTheDocument()
    expect(actionsRail).toHaveClass('self-center')
    expect(actionsRail).not.toHaveClass('mt-1')
  })

  it('lays out compact inline rows on the shared anatomy grid with embedded actions', async () => {
    const compactRowFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Grant ${index + 1}`, srOnly: true },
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

    const grantSchema = z.object({
      grants: z.array(z.object({ grantType: z.string(), detail: z.string().optional() })),
    })

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={compactRowFields}
        defaultValues={{ grants: [{ grantType: 'senses', detail: 'Darkvision' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    const inlineRow = document.querySelector('[data-array-item-anatomy-inline-row]')
    expect(inlineRow).toBeInTheDocument()
    const anatomyGrid = document.querySelector('[data-array-item-anatomy-grid]')
    expect(anatomyGrid).toBeInTheDocument()
    expect(anatomyGrid?.querySelector('[data-field-row-anatomy]')).toBeNull()

    const actionsRail = anatomyGrid!.querySelector('[aria-label="Item actions"]')
    expect(actionsRail).toBeInTheDocument()
    expect(actionsRail).not.toHaveClass('mt-1')
    expect(actionsRail?.closest('[data-array-item-anatomy-actions]')).toBeInTheDocument()
  })

  it('honors FieldRow width tokens inside compact inline rows', async () => {
    const compactWidthFields: FormItem[] = [
      {
        kind: 'array',
        name: 'utilizes',
        heading: { label: 'Utilize actions' },
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Action ${index + 1}`, primaryField: 'description' },
        },
        fields: [
          {
            kind: 'row',
            fields: [
              {
                type: 'text',
                name: 'description',
                label: 'Description',
                required: true,
                width: 'full',
              },
              {
                type: 'number',
                name: 'dc',
                label: 'DC',
                required: true,
                digits: 2,
                width: 'auto',
              },
            ],
          },
        ],
        addAction: { label: 'Add utilize action' },
      },
    ]

    const utilizeSchema = z.object({
      utilizes: z.array(z.object({ description: z.string(), dc: z.number() })),
    })

    render(
      <Form<z.infer<typeof utilizeSchema>>
        schema={utilizeSchema}
        fields={compactWidthFields}
        defaultValues={{ utilizes: [{ description: 'Pick a lock', dc: 15 }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(document.querySelector('[data-array-item-anatomy-grid]')).toBeInTheDocument()

    expect(
      screen.getByRole('textbox', { name: 'Description' }).closest('[data-field-row-participant]'),
    ).toHaveClass('min-w-0', 'w-full')
    expect(
      screen.getByRole('spinbutton', { name: 'DC' }).closest('[data-field-row-participant]'),
    ).toHaveClass('w-fit')
  })

  it('centers unlabeled compact inline grip and actions in the shared anatomy grid cell', () => {
    const centeredCompactRowFields: FormItem[] = [
      {
        kind: 'array',
        name: 'examples',
        heading: { label: 'Examples' },
        item: {
          variant: 'compact',
          headerVisibility: 'hidden',
          reorder: 'dragHandle',
          header: { fallback: (index) => `Example ${index + 1}`, primaryField: 'value' },
        },
        fields: [
          {
            kind: 'row',
            fields: [{ type: 'text', name: 'value', label: '', placeholder: 'Example…' }],
          },
        ],
        addAction: { label: 'Add example' },
      },
    ]

    const exampleSchema = z.object({
      examples: z.array(z.object({ value: z.string() })),
    })

    render(
      <Form<z.infer<typeof exampleSchema>>
        schema={exampleSchema}
        fields={centeredCompactRowFields}
        defaultValues={{ examples: [{ value: '' }, { value: 'Second' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(document.querySelector('[data-array-item-anatomy-inline-row]')).toBeInTheDocument()
    expect(document.querySelector('[data-array-item-anatomy-grid]')).toBeInTheDocument()
    expect(document.querySelector('[data-field-row-anatomy]')).toBeNull()

    expect(document.querySelector('[data-array-item-anatomy-grip]')).toHaveClass(
      'ui-collapsible-list-item__chrome',
    )
    expect(document.querySelector('[data-array-item-anatomy-actions]')).toHaveClass(
      'ui-collapsible-list-item__chrome',
    )
  })

  it('keeps movement-shaped inline chrome on the anatomy grid when the message track grows', async () => {
    function MovementFeetErrorEffect({
      form,
      message,
    }: {
      form: UseFormReturn<MovementChromeStabilityValues>
      message?: string
    }) {
      React.useEffect(() => {
        form.clearErrors('movement.0.feet')
        if (message) {
          form.setError('movement.0.feet', { type: 'manual', message })
        }
      }, [form, message])
      return null
    }

    function MovementChromeFixture({ errorMessage }: { errorMessage?: string }) {
      return (
        <Form<MovementChromeStabilityValues>
          id="movement-chrome-test"
          schema={movementChromeStabilitySchema}
          fields={movementChromeStabilityFields}
          defaultValues={{ movement: [{ mode: 'walk', feet: 30 }] }}
          onSubmit={vi.fn()}
          header={(form) => <MovementFeetErrorEffect form={form} message={errorMessage} />}
          footer={<button type="submit">Save</button>}
        />
      )
    }

    const assertAnatomyGridChrome = () => {
      const anatomyGrid = document.querySelector('[data-array-item-anatomy-grid]')
      expect(anatomyGrid).toBeInTheDocument()
      expect(anatomyGrid?.querySelector('[data-field-row-anatomy]')).toBeNull()

      const actions = document.querySelector(
        '[data-array-item-anatomy-actions]',
      ) as HTMLElement | null

      expect(document.querySelector('[data-array-item-anatomy-grip]')).toBeNull()
      expect(actions).toBeInTheDocument()
      expect(actions).toHaveClass('ui-collapsible-list-item__chrome')
      expect(anatomyGrid).toContainElement(actions)
    }

    const { rerender } = render(<MovementChromeFixture />)
    assertAnatomyGridChrome()

    rerender(
      <MovementChromeFixture errorMessage="Speed must be a positive whole number and cannot exceed the species movement cap for this mode." />,
    )

    assertAnatomyGridChrome()
  })

  it('shows issue badge, row summary, and legend link after failed submit', async () => {
    const user = userEvent.setup()

    render(
      <Form<z.infer<typeof rowIssueSchema>>
        id="issue-form"
        schema={rowIssueSchema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={{
          traits: [
            { name: 'Darkvision', description: '' },
            { name: 'Keen Senses', description: '' },
          ],
        }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getAllByRole('button', { name: /Expand .*Trait/ })).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      screen.queryByRole('button', { name: '1 issue in Traits · Darkvision' }),
    ).not.toBeInTheDocument()
    const issueLink = screen.getByRole('button', { name: 'Review 1 issue in 1 row in Traits' })
    expect(issueLink).toBeInTheDocument()
    const traitsFieldset = screen.getByRole('group', { name: /^Traits$/ })
    expect(traitsFieldset.querySelector('legend')).not.toContainElement(issueLink)
    expect(traitsFieldset).toHaveAccessibleName('Traits')
    expect(traitsFieldset).not.toHaveAccessibleName(/Review/)
    expect(screen.getByRole('alert')).toHaveTextContent('Review this trait before saving')
    expect(screen.getByRole('button', { name: /Collapse .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('keeps submit-time expansion out of persisted collapse overrides', async () => {
    const user = userEvent.setup()
    const uiStateKey = 'validation-session-collapse'

    render(
      <Form<z.infer<typeof rowIssueSchema>>
        uiStateKey={uiStateKey}
        schema={rowIssueSchema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={{
          traits: [
            { name: 'Darkvision', description: '' },
            { name: 'Keen Senses', description: '' },
          ],
        }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('button', { name: /Collapse .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(readArrayItemCollapseOverrides(uiStateKey, 'traits')).toBeUndefined()
  })

  it('allows a user to collapse a row that validation opened', async () => {
    const user = userEvent.setup()
    const uiStateKey = 'validation-session-manual-collapse'

    render(
      <Form<z.infer<typeof rowIssueSchema>>
        uiStateKey={uiStateKey}
        schema={rowIssueSchema}
        fields={collapsibleTraitFieldsSimpleHeader}
        defaultValues={{
          traits: [
            { name: 'Darkvision', description: '' },
            { name: 'Keen Senses', description: '' },
          ],
        }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    const collapseButton = await screen.findByRole('button', { name: /Collapse .*Darkvision/ })
    expect(collapseButton).toHaveAttribute('aria-expanded', 'true')

    await user.click(collapseButton)

    expect(screen.getByRole('button', { name: /Expand .*Darkvision/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(readArrayItemCollapseOverrides(uiStateKey, 'traits')).toEqual({ 'index:0': 'closed' })
  })

  it('shows per-field error text inline on compact rows', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(
        z.object({
          rarity: z.string().min(1),
          quantity: z.string().min(1),
        }),
      ),
    })

    const compactGrantFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Grant ${index + 1}`, srOnly: true },
        },
        fields: [
          { type: 'select', name: 'rarity', label: 'Rarity', options: [], required: true },
          { type: 'text', name: 'quantity', label: 'Quantity', required: true },
        ],
        addAction: { label: 'Add grant' },
        min: 1,
      },
    ]

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={compactGrantFields}
        defaultValues={{ grants: [{ rarity: '', quantity: '' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Rarity' })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
      expect(screen.getByRole('textbox', { name: 'Quantity' })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })

    expect(screen.getByText('Choose a rarity.')).toBeInTheDocument()
    expect(screen.getByText('Quantity is required.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('group', { name: 'Item actions' })).queryByRole('button', {
        name: /issues/i,
      }),
    ).not.toBeInTheDocument()
  })

  describe('compact row-level validation display', () => {
    const compactItemSchema = z.object({
      token: z.string().optional(),
      note: z.string().optional(),
    })

    const compactRowIssueSchema = z
      .object({ items: z.array(compactItemSchema).min(1) })
      .superRefine((values, ctx) => {
        if (values.items[0]?.token !== 'ok') {
          addCustomRefinementIssue(ctx, 'Row incompatible', ['items', 0])
        }
      })

    const flatNoHeaderCompactFields: FormItem[] = [
      {
        kind: 'array',
        name: 'items',
        heading: { label: 'Items' },
        item: {
          variant: 'compact',
          collapsible: false,
          header: {
            fallback: (index) => `Item ${index + 1}`,
            primary: () => 'Summary line',
            srOnly: true,
          },
        },
        fields: [{ type: 'text', name: 'token', label: 'Token' }],
        addAction: { label: 'Add item' },
        min: 1,
      },
    ]

    const flatWithHeaderCompactFields: FormItem[] = [
      {
        kind: 'array',
        name: 'items',
        heading: { label: 'Items' },
        item: {
          variant: 'compact',
          collapsible: false,
          header: {
            fallback: (index) => `Item ${index + 1}`,
            primary: () => 'Visible item title',
          },
        },
        fields: [
          { type: 'text', name: 'token', label: 'Token' },
          { type: 'text', name: 'note', label: 'Note' },
        ],
        addAction: { label: 'Add item' },
        min: 1,
      },
    ]

    async function expectCompactRowIssueAfterSubmit(
      fields: FormItem[],
      options?: { primaryText?: string },
    ) {
      const user = userEvent.setup()
      render(
        <Form
          schema={compactRowIssueSchema}
          fields={fields}
          defaultValues={{ items: [{ token: '', note: '' }] }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      if (options?.primaryText) {
        expect(screen.getByText(options.primaryText)).toBeInTheDocument()
      }

      await user.click(screen.getByRole('button', { name: 'Save' }))

      expect(
        screen.getByRole('button', { name: 'Review 1 issue in 1 row in Items' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('Row incompatible')
      expect(screen.queryByRole('button', { name: /Expand/i })).not.toBeInTheDocument()
    }

    it('surfaces nested array row issues after failed submit', async () => {
      const user = userEvent.setup()
      const nestedSchema = z
        .object({
          resolution: z.object({
            target: z.object({
              requirements: z.array(compactItemSchema).min(1),
            }),
          }),
        })
        .superRefine((values, ctx) => {
          if (values.resolution.target.requirements[0]?.token !== 'ok') {
            addCustomRefinementIssue(ctx, 'Row incompatible', [
              'resolution',
              'target',
              'requirements',
              0,
            ])
          }
        })
      const nestedFields: FormItem[] = [
        {
          kind: 'array',
          name: 'resolution.target.requirements',
          heading: { label: 'Requirements' },
          item: {
            variant: 'compact',
            collapsible: false,
            header: {
              fallback: (index) => `Requirement ${index + 1}`,
              primary: () => 'It can see you',
              srOnly: true,
            },
          },
          fields: [{ type: 'text', name: 'token', label: 'Token' }],
          addAction: { label: 'Add requirement' },
          min: 1,
        },
      ]

      render(
        <Form
          schema={nestedSchema}
          fields={nestedFields}
          defaultValues={{
            resolution: { target: { requirements: [{ token: '' }] } },
          }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Save' }))

      expect(
        screen.getByRole('button', { name: 'Review 1 issue in 1 row in Requirements' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('Row incompatible')
    })

    it('surfaces index-only row issues on flatNoHeader compact rows after failed submit', async () => {
      await expectCompactRowIssueAfterSubmit(flatNoHeaderCompactFields)
    })

    it('surfaces index-only row issues on flatWithHeader compact rows after failed submit', async () => {
      await expectCompactRowIssueAfterSubmit(flatWithHeaderCompactFields, {
        primaryText: 'Visible item title',
      })
    })

    it('surfaces index-only row issues on detailed flat requirement-shaped rows', async () => {
      const user = userEvent.setup()
      const requirementRowSchema = z.object({
        kind: z.string().optional(),
        who: z.string().optional(),
      })
      const detailedRequirementSchema = z
        .object({
          resolution: z.object({
            target: z.object({
              requirements: z
                .array(requirementRowSchema.extend({ token: z.string().optional() }))
                .min(1),
            }),
          }),
        })
        .superRefine((values, ctx) => {
          if (values.resolution.target.requirements[0]?.token !== 'ok') {
            addCustomRefinementIssue(ctx, 'Row incompatible', [
              'resolution',
              'target',
              'requirements',
              0,
            ])
          }
        })

      const detailedRequirementFields: FormItem[] = [
        {
          kind: 'array',
          name: 'resolution.target.requirements',
          heading: { label: 'Requirements' },
          addAction: { label: 'Add a requirement' },
          min: 1,
          item: {
            reorder: false,
            collapsible: true,
            resolveCollapsible: () => false,
            header: {
              fallback: (index) => `Requirement ${index + 1}`,
              primary: () => 'It can see you',
            },
          },
          fields: [{ type: 'text', name: 'token', label: 'Token' }],
        },
      ]

      render(
        <Form
          schema={detailedRequirementSchema}
          fields={detailedRequirementFields}
          defaultValues={{
            resolution: {
              target: { requirements: [{ kind: 'sight', who: 'target', token: '' }] },
            },
          }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Save' }))

      expect(
        screen.getByRole('button', { name: 'Review 1 issue in 1 row in Requirements' }),
      ).toBeInTheDocument()
      expect(screen.getByText('Row incompatible')).toBeInTheDocument()
      expect(
        document.querySelector('[data-array-item-prefix="resolution.target.requirements.0"]'),
      ).toBeTruthy()
    })

    it('clears compact row issues when the row becomes valid again', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      render(
        <Form
          schema={compactRowIssueSchema}
          fields={flatNoHeaderCompactFields}
          defaultValues={{ items: [{ token: '', note: '' }] }}
          onSubmit={onSubmit}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Save' }))
      expect(screen.getByRole('alert')).toHaveTextContent('Row incompatible')

      await user.type(screen.getByRole('textbox', { name: 'Token' }), 'ok')
      await user.click(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(onSubmit).toHaveBeenCalled())
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Review .*issue/i })).not.toBeInTheDocument()
    })

    it('scrolls fieldless compact rows into view from the legend issue link', async () => {
      const user = userEvent.setup()
      const scrollIntoView = vi.fn()
      Element.prototype.scrollIntoView = scrollIntoView

      render(
        <Form
          schema={compactRowIssueSchema}
          fields={flatNoHeaderCompactFields}
          defaultValues={{ items: [{ token: '', note: '' }] }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Save' }))
      scrollIntoView.mockClear()

      await user.click(screen.getByRole('button', { name: 'Review 1 issue in 1 row in Items' }))

      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
    })

    it('omits issue summary chrome on valid compact rows', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      render(
        <Form
          schema={compactRowIssueSchema}
          fields={flatNoHeaderCompactFields}
          defaultValues={{ items: [{ token: 'ok', note: '' }] }}
          onSubmit={onSubmit}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(onSubmit).toHaveBeenCalled())
      expect(document.querySelector('[data-array-item-issue-summary]')).not.toBeInTheDocument()
    })
  })

  it('surfaces a joined row summary on compact rows when errorPlacement is row', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(
        z.object({
          rarity: z.string().min(1),
          quantity: z.string().min(1),
        }),
      ),
    })

    const compactGrantFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        errorPlacement: 'row',
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Grant ${index + 1}`, srOnly: true },
        },
        fields: [
          { type: 'select', name: 'rarity', label: 'Rarity', options: [], required: true },
          { type: 'text', name: 'quantity', label: 'Quantity', required: true },
        ],
        addAction: { label: 'Add grant' },
        min: 1,
      },
    ]

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={compactGrantFields}
        defaultValues={{ grants: [{ rarity: '', quantity: '' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Rarity' })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })

    expect(screen.queryByText('Choose a rarity.')).not.toBeInTheDocument()
    expect(screen.queryByText('Quantity is required.')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a rarity. · Quantity is required.')
  })

  it('appends defaults from addActionMenu selections', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(
        z.object({
          grantType: z.string().optional(),
          detail: z.string().optional(),
        }),
      ),
    })

    const addActionMenuFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        addAction: {
          label: 'Add grant',
          menu: {
            searchNoun: { singular: 'grant', plural: 'grants' },
            groups: [{ id: 'traits', label: 'Traits' }],
            items: [
              {
                id: 'movement-bonus',
                label: 'Movement bonus',
                description: 'Increase speed',
                groupId: 'traits',
                appendDefaults: { grantType: 'movement', detail: 'Walk +5' },
              },
              {
                id: 'language',
                label: 'Language',
                groupId: 'traits',
                appendDefaults: () => ({ grantType: 'languages' }),
              },
            ],
          },
        },
        item: {
          collapsible: true,
          header: {
            fallback: (index) => `Grant ${index + 1}`,
            primary: (values) => (values.grantType as string | undefined) ?? undefined,
          },
        },
        fields: [
          { type: 'text', name: 'grantType', label: 'Grant type' },
          { type: 'text', name: 'detail', label: 'Detail' },
        ],
      },
    ]

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={addActionMenuFields}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    await user.click(screen.getByRole('menuitem', { name: /Movement bonus/i }))

    expect(screen.getByDisplayValue('movement')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Walk +5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Collapse .*movement/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('textbox', { name: 'Grant type' })).toHaveFocus()
  })

  it('applies duplicate policy states in addActionMenu', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(z.object({ grantType: z.string().optional() })),
    })

    const duplicateFields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        addAction: {
          label: 'Add grant',
          menu: {
            searchNoun: { singular: 'grant', plural: 'grants' },
            groups: [{ id: 'traits', label: 'Traits' }],
            items: [
              {
                id: 'movement-bonus',
                label: 'Movement bonus',
                groupId: 'traits',
                appendDefaults: { grantType: 'movement' },
                duplicatePolicy: 'block',
                isDuplicate: (items) =>
                  (items as Array<{ grantType?: string }>).some(
                    (row) => row.grantType === 'movement',
                  ),
              },
              {
                id: 'language',
                label: 'Language',
                groupId: 'traits',
                appendDefaults: { grantType: 'languages' },
                duplicatePolicy: 'warn',
                isDuplicate: (items) =>
                  (items as Array<{ grantType?: string }>).some(
                    (row) => row.grantType === 'languages',
                  ),
              },
            ],
          },
        },
        fields: [{ type: 'text', name: 'grantType', label: 'Grant type' }],
      },
    ]

    render(
      <Form<z.infer<typeof grantSchema>>
        schema={grantSchema}
        fields={duplicateFields}
        defaultValues={{ grants: [{ grantType: 'movement' }, { grantType: 'languages' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    expect(screen.getAllByText('Already added')).toHaveLength(2)
    expect(screen.queryByRole('option', { name: /Movement bonus/i })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Language/i })).toBeInTheDocument()
  })

  describe('item presentation matrix', () => {
    it('renders unlabeled stacked rows without visible item headers when headerVisibility is hidden', async () => {
      const user = userEvent.setup()
      const fields: FormItem[] = [
        {
          kind: 'array',
          name: 'movement',
          heading: { label: 'Movement' },
          item: {
            variant: 'compact',
            headerVisibility: 'hidden',
            header: {
              fallback: (index) => `Movement ${index + 1}`,
              primaryField: 'mode',
            },
          },
          fields: [
            { type: 'text', name: 'mode', label: 'Mode', required: true },
            { type: 'text', name: 'feet', label: 'Feet', required: true },
          ],
          addAction: { label: 'Add speed' },
        },
      ]

      render(
        <Form<{ movement: Array<{ mode: string; feet: string }> }>
          schema={z.object({
            movement: z.array(z.object({ mode: z.string(), feet: z.string() })),
          })}
          fields={fields}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Add speed' }))

      expect(document.querySelector('[data-array-item-flat-no-header]')).toBeInTheDocument()
      expect(
        document.querySelector('[data-array-item-content-layout="stacked"]'),
      ).toBeInTheDocument()
      expect(screen.queryByText('Movement 1')).not.toBeInTheDocument()
      expect(screen.getByRole('group', { name: 'Movement · Movement 1' })).toBeInTheDocument()
    })

    it('keeps collapsible header anatomy when headerVisibility hidden is normalized', async () => {
      render(
        <Form<{ traits: Array<{ name: string }> }>
          schema={z.object({ traits: z.array(z.object({ name: z.string() })) })}
          fields={[
            {
              kind: 'array',
              name: 'traits',
              heading: { label: 'Traits' },
              item: {
                collapsible: true,
                headerVisibility: 'hidden',
                header: { fallback: (index) => `Trait ${index + 1}`, primaryField: 'name' },
              },
              fields: [{ type: 'text', name: 'name', label: 'Trait name' }],
              addAction: { label: 'Add trait' },
            },
          ]}
          defaultValues={{ traits: [{ name: 'Darkvision' }] }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      expect(screen.getByRole('button', { name: /Collapse .*Darkvision/ })).toBeInTheDocument()
    })

    it('renders equivalent flatNoHeader chrome for bare text, row wrap, and inlineSentence', async () => {
      const user = userEvent.setup()
      const baseItem = {
        variant: 'compact' as const,
        headerVisibility: 'hidden' as const,
        header: { fallback: (index: number) => `Row ${index + 1}` },
      }

      const cases: FormItem[][] = [
        [{ type: 'text', name: 'value', label: 'Value', required: true }],
        [
          {
            kind: 'row',
            fields: [{ type: 'text', name: 'value', label: 'Value', required: true }],
          },
        ],
        [
          {
            type: 'inlineSentence',
            name: 'sentence',
            label: 'Value',
            labelVisibility: 'srOnly',
            segments: [
              {
                kind: 'select',
                name: 'value',
                options: [{ value: 'sample', label: 'Sample' }],
                defaultValue: 'sample',
                width: 'full',
              },
            ],
          },
        ],
      ]

      for (const fields of cases) {
        const { unmount } = render(
          <Form<{ rows: Array<{ value: string }> }>
            schema={z.object({ rows: z.array(z.object({ value: z.string() })) })}
            fields={[
              {
                kind: 'array',
                name: 'rows',
                heading: { label: 'Rows' },
                item: baseItem,
                fields,
                addAction: { label: 'Add row' },
              },
            ]}
            onSubmit={vi.fn()}
            footer={<button type="submit">Save</button>}
          />,
        )

        await user.click(screen.getByRole('button', { name: 'Add row' }))

        const flatShell = document.querySelector('[data-array-item-flat-no-header]')
        expect(flatShell).toBeInTheDocument()
        expect(flatShell).toHaveAttribute('data-array-item-content-layout', 'inline')
        expect(document.querySelector('[data-array-item-anatomy-inline-row]')).toBeInTheDocument()
        expect(document.querySelector('[data-array-item-anatomy-grid]')).toBeInTheDocument()
        const itemShell = document.querySelector('[data-array-item-prefix="rows.0"]')
        expect(itemShell).toHaveClass('bg-surface-faint')
        expect(itemShell).not.toHaveClass('bg-surface-subtle')

        unmount()
      }
    })

    it('shows a drag handle only when more than one item can be reordered', async () => {
      const user = userEvent.setup()
      const fields: FormItem[] = [
        {
          kind: 'array',
          name: 'tags',
          heading: { label: 'Tags' },
          item: {
            variant: 'compact',
            headerVisibility: 'hidden',
            header: { fallback: (index) => `Tag ${index + 1}`, srOnly: true },
          },
          fields: [{ type: 'text', name: 'label', label: 'Label', required: true }],
          addAction: { label: 'Add tag' },
        },
      ]

      render(
        <Form<{ tags: Array<{ label: string }> }>
          schema={z.object({ tags: z.array(z.object({ label: z.string() })) })}
          fields={fields}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'Add tag' }))
      const anatomyGrid = document.querySelector('[data-array-item-anatomy-grid]') as HTMLElement
      expect(anatomyGrid).toBeInTheDocument()
      expect(anatomyGrid).not.toHaveClass('ui-array-item-anatomy--grip')
      expect(anatomyGrid.querySelector('[aria-hidden="true"][class*="opacity-0"]')).toBeNull()

      await user.click(screen.getByRole('button', { name: 'Add tag' }))
      expect(screen.getAllByLabelText(/Drag to reorder/i)).toHaveLength(2)
      expect(document.querySelector('[data-array-item-anatomy-grid]')).toHaveClass(
        'ui-array-item-anatomy--grip',
      )

      await user.click(screen.getAllByRole('button', { name: /Remove/i })[1]!)
      expect(document.querySelector('[data-array-item-anatomy-grid]')).not.toHaveClass(
        'ui-array-item-anatomy--grip',
      )
    })
  })
})
