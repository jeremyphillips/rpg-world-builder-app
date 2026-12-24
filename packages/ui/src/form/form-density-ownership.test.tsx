import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { useEffect } from 'react'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import { resolveDependentSectionStackClasses } from '../components/field/anatomy/field-dependent.variants'
import { Input } from '../components/field/primitives/input/input.client'
import { FormFieldStack } from './containers/form-field-stack.client'
import type { FormItem } from './field-config'
import { DEFAULT_FORM_DENSITY } from './form-density'
import { Form } from './shells/form.client'
import { TabbedForm, type TabbedFormTab } from './shells/tabbed-form.client'
import {
  FormSectionProvider,
  type FormSectionProviderProps,
  useFieldPresentationSize,
  useFormSectionRhythm,
} from './context/form-section.context'
import { FormItems } from './containers/form-items.client'
import { useFieldControlProps } from './index'

function ParityControlSlot({ name }: { name: string }) {
  const { register } = useFormContext<Record<string, string>>()
  const { controlSize, ...controlProps } = useFieldControlProps()
  return (
    <Input
      {...register(name)}
      {...controlProps}
      size={controlSize}
      aria-invalid={controlProps['aria-invalid']}
    />
  )
}

function ParityContentSlot() {
  const presentationSize = useFieldPresentationSize()
  const rhythm = useFormSectionRhythm()
  return (
    <div
      data-testid="parity-content-slot"
      data-slot-presentation-size={presentationSize}
      data-slot-rhythm={rhythm}
    >
      <p>Read-only content slot body</p>
    </div>
  )
}

function ParityEffectSlot() {
  const { setValue, watch } = useFormContext<Record<string, string | undefined>>()
  const presentationSize = useFieldPresentationSize()
  const rhythm = useFormSectionRhythm()
  useEffect(() => {
    setValue('effectSeed', 'done', { shouldDirty: true })
  }, [setValue])
  return (
    <span
      data-testid="parity-effect-slot"
      data-slot-presentation-size={presentationSize}
      data-slot-rhythm={rhythm}
      data-effect-seed={watch('effectSeed') ?? ''}
      hidden
    />
  )
}

function buildParityMatrixFields(): FormItem[] {
  return [
    { type: 'text', name: 'registered', label: 'Registered text', required: true },
    {
      kind: 'slot',
      composition: 'control',
      name: 'controlSlotField',
      boundNames: ['controlSlot'],
      heading: { label: 'Control slot' },
      required: true,
      render: () => <ParityControlSlot name="controlSlot" />,
    },
    {
      kind: 'slot',
      composition: 'group',
      name: 'groupSlot',
      items: [
        { type: 'text', name: 'groupSlotText', label: 'Group slot text', required: true },
        {
          kind: 'group',
          heading: { label: 'Nested compact in slot' },
          density: 'compact',
          fields: [{ type: 'text', name: 'nestedInSlot', label: 'Nested in slot group' }],
        },
      ],
    },
    {
      kind: 'slot',
      composition: 'content',
      name: 'contentSlot',
      render: () => <ParityContentSlot />,
    },
    {
      kind: 'slot',
      composition: 'effect',
      name: 'effectSlot',
      render: () => <ParityEffectSlot />,
    },
    {
      kind: 'array',
      name: 'compactSibling',
      heading: { label: 'Compact array sibling' },
      fields: [{ type: 'text', name: 'itemName', label: 'Array item field' }],
      addAction: { label: 'Add item' },
    },
  ]
}

function expectSchemaControlParity(label: string, density: 'comfortable' | 'compact'): void {
  const controlClass = density === 'comfortable' ? 'ui-field-control--md' : 'ui-field-control--sm'
  const presentationSize = density === 'comfortable' ? 'md' : 'sm'
  const stackGap = density === 'comfortable' ? 'gap-6' : 'gap-4'
  const input = screen.getByRole('textbox', { name: label })
  expect(input).toHaveClass(controlClass)
  const presentationHost =
    input.closest('[data-field-anatomy]') ?? input.closest('[data-field-row-participant]')
  expect(presentationHost).toHaveAttribute('data-field-presentation-size', presentationSize)
  expect(input.closest(`.${stackGap}`)).toBeInTheDocument()
}

function expectSlotSectionContextParity(
  testId: 'parity-content-slot' | 'parity-effect-slot',
  density: 'comfortable' | 'compact',
): void {
  const presentationSize = density === 'comfortable' ? 'md' : 'sm'
  const rhythm = density
  const stackGap = density === 'comfortable' ? 'gap-6' : 'gap-4'
  const probe = screen.getByTestId(testId)
  expect(probe).toHaveAttribute('data-slot-presentation-size', presentationSize)
  expect(probe).toHaveAttribute('data-slot-rhythm', rhythm)
  expect(probe.closest(`.${stackGap}`)).toBeInTheDocument()
}

function walkFiles(dir: string, matcher: RegExp, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist') continue
      walkFiles(path, matcher, files)
      continue
    }
    if (matcher.test(path)) files.push(path)
  }
  return files
}

function countProductionControlSizeOverrides(root: string): number {
  const files = walkFiles(join(root, 'apps/dashboard/src'), /-form-fields.*\.ts$/)
  let count = 0
  for (const file of files) {
    if (file.endsWith('.test.ts')) continue
    const source = readFileSync(file, 'utf8')
    const matches = source.match(/controlSizeOverride\s*:/g)
    if (matches) count += matches.length
  }
  return count
}

describe('form density ownership guards', () => {
  it('allows exactly one production controlSizeOverride (campaign name)', () => {
    const repoRoot = join(__dirname, '../../../..')
    expect(countProductionControlSizeOverrides(repoRoot)).toBe(1)
  })

  it('does not reconstruct density in TabbedFormPanels', () => {
    const source = readFileSync(join(__dirname, 'shells/tabbed-form-panels.client.tsx'), 'utf8')
    expect(source).not.toContain('resolveFormDensity')
  })
})

describe('shell density parity', () => {
  const schema = z.object({ name: z.string() })
  const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name' }]

  it('FormFieldStack compact matches explicit compact density', () => {
    function Harness() {
      const form = useForm({ defaultValues: { name: '' } })
      return (
        <FormProvider {...form}>
          <FormFieldStack fields={fields} idPrefix="parity" density="compact" />
        </FormProvider>
      )
    }

    render(<Harness />)
    expect(screen.getByLabelText('Name').closest('.gap-4')).toBeInTheDocument()
    const fieldRoot = screen.getByLabelText('Name').closest('[data-field-anatomy]')
    expect(fieldRoot).toHaveClass('ui-field')
    expect(fieldRoot).toHaveAttribute('data-field-presentation-size', 'sm')
    const labelRegionClass = fieldRoot?.querySelector('[data-field-label-region]')?.className ?? ''
    expect(labelRegionClass).toContain('ui-field__heading')
  })

  const parityTabs: TabbedFormTab[] = [
    {
      id: 'main',
      label: 'Main',
      fields: [{ type: 'text', name: 'name', label: 'Name' }],
    },
  ]

  function assertShellDensityRhythmAndControl(
    label: string,
    stackGapClass: 'gap-4' | 'gap-6',
    controlClass: 'ui-field-control--sm' | 'ui-field-control--md',
  ) {
    expect(screen.getByLabelText(label).closest(`.${stackGapClass}`)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: label })).toHaveClass(controlClass)
  }

  it('Form defaults to DEFAULT_FORM_DENSITY (comfortable)', () => {
    render(<Form schema={schema} fields={fields} onSubmit={() => undefined} />)
    assertShellDensityRhythmAndControl('Name', 'gap-6', 'ui-field-control--md')
    expect(DEFAULT_FORM_DENSITY).toBe('comfortable')
  })

  it('TabbedForm defaults to DEFAULT_FORM_DENSITY when density is omitted', () => {
    render(<TabbedForm schema={schema} tabs={parityTabs} onSubmit={() => undefined} />)
    assertShellDensityRhythmAndControl('Name', 'gap-6', 'ui-field-control--md')
  })

  it('omitted Form and TabbedForm density match each other', () => {
    const { unmount: unmountForm } = render(
      <Form schema={schema} fields={fields} onSubmit={() => undefined} />,
    )
    const formStackGap = screen.getByLabelText('Name').closest('.gap-6')?.className
    const formControlClass = screen.getByRole('textbox', { name: 'Name' }).className
    unmountForm()

    render(<TabbedForm schema={schema} tabs={parityTabs} onSubmit={() => undefined} />)
    const tabbedStackGap = screen.getByLabelText('Name').closest('.gap-6')?.className
    const tabbedControlClass = screen.getByRole('textbox', { name: 'Name' }).className

    expect(tabbedStackGap).toBe(formStackGap)
    expect(tabbedControlClass).toBe(formControlClass)
  })

  const tabPresentationTabs: TabbedFormTab[] = [
    {
      id: 'details',
      label: 'Details',
      fields: [
        { type: 'text', name: 'title', label: 'Title' },
        { type: 'text', name: 'subtitle', label: 'Subtitle' },
      ],
    },
  ]

  const tabPresentationSchema = z.object({
    title: z.string(),
    subtitle: z.string(),
  })

  function tabSectionTrigger(): HTMLElement {
    return screen.getByRole('button', { name: 'Details' })
  }

  it.each(['comfortable', 'compact'] as const)(
    'TabbedForm section control and fields follow shell density at %s',
    (density) => {
      const stackGapClass = density === 'comfortable' ? 'gap-6' : 'gap-4'
      const segmentSizeClass = density === 'comfortable' ? 'px-3' : 'ui-compact-control'

      render(
        <TabbedForm
          schema={tabPresentationSchema}
          tabs={tabPresentationTabs}
          density={density}
          onSubmit={() => undefined}
        />,
      )

      expect(tabSectionTrigger().className).toContain(segmentSizeClass)
      assertShellDensityRhythmAndControl(
        'Title',
        stackGapClass,
        density === 'comfortable' ? 'ui-field-control--md' : 'ui-field-control--sm',
      )

      const panelRegion = screen.getByRole('region', { name: 'Details' })
      const panelListRhythmStack = panelRegion.parentElement
      expect(panelListRhythmStack).toHaveClass(stackGapClass)
      expect(panelListRhythmStack).not.toContainElement(
        screen.getByRole('group', { name: 'Form sections' }),
      )
    },
  )

  it('explicit compact density matches between Form and TabbedForm', () => {
    const { unmount: unmountForm } = render(
      <Form schema={schema} fields={fields} density="compact" onSubmit={() => undefined} />,
    )
    const formStackGap = screen.getByLabelText('Name').closest('.gap-4')?.className
    const formControlClass = screen.getByRole('textbox', { name: 'Name' }).className
    unmountForm()

    render(
      <TabbedForm schema={schema} tabs={parityTabs} density="compact" onSubmit={() => undefined} />,
    )
    const tabbedStackGap = screen.getByLabelText('Name').closest('.gap-4')?.className
    const tabbedControlClass = screen.getByRole('textbox', { name: 'Name' }).className

    expect(tabbedStackGap).toBe(formStackGap)
    expect(tabbedControlClass).toBe(formControlClass)
  })
})

describe('nested group density', () => {
  const schema = z.object({
    outer: z.string(),
    inner: z.string(),
    outerSibling: z.string(),
  })

  const fields: FormItem[] = [
    {
      kind: 'group',
      heading: { label: 'Outer' },
      fields: [
        { type: 'text', name: 'outer', label: 'Outer field' },
        {
          kind: 'group',
          heading: { label: 'Inner' },
          density: 'compact',
          fields: [{ type: 'text', name: 'inner', label: 'Inner field' }],
        },
        { type: 'text', name: 'outerSibling', label: 'Outer sibling' },
      ],
    },
  ]

  it('applies compact density inside nested group and reverts for following siblings', () => {
    render(<Form schema={schema} fields={fields} onSubmit={() => undefined} />)

    expect(screen.getByRole('textbox', { name: 'Outer field' })).toHaveClass('ui-field-control--md')
    expect(screen.getByRole('textbox', { name: 'Inner field' })).toHaveClass('ui-field-control--sm')
    expect(screen.getByRole('textbox', { name: 'Outer sibling' })).toHaveClass(
      'ui-field-control--md',
    )
  })
})

describe('array under comfortable parent', () => {
  const schema = z.object({
    traits: z.array(z.object({ name: z.string() })),
    sibling: z.string(),
  })

  const fields: FormItem[] = [
    {
      kind: 'array',
      name: 'traits',
      heading: { label: 'Traits' },
      fields: [{ type: 'text', name: 'name', label: 'Trait name' }],
      addAction: { label: 'Add trait' },
      item: { collapsible: true, header: { fallback: (i) => `Trait ${i + 1}` } },
    },
    { type: 'text', name: 'sibling', label: 'Sibling field' },
  ]

  it('uses compact item fields inside array without density while sibling stays comfortable', () => {
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ traits: [{ name: '' }] }}
        onSubmit={() => undefined}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Trait name' })).toHaveClass('ui-field-control--sm')
    expect(screen.getByRole('textbox', { name: 'Sibling field' })).toHaveClass(
      'ui-field-control--md',
    )
  })
})

describe('row inheritance', () => {
  const schema = z.object({ left: z.string(), right: z.string() })
  const fields: FormItem[] = [
    {
      kind: 'group',
      heading: { label: 'Compact group' },
      density: 'compact',
      fields: [
        {
          kind: 'row',
          fields: [
            { type: 'text', name: 'left', label: 'Left' },
            { type: 'text', name: 'right', label: 'Right' },
          ],
        },
      ],
    },
  ]

  it('inherits compact density through rows without introducing a density boundary', () => {
    render(<Form schema={schema} fields={fields} onSubmit={() => undefined} />)
    expect(screen.getByRole('textbox', { name: 'Left' })).toHaveClass('ui-field-control--sm')
    expect(screen.getByRole('textbox', { name: 'Right' })).toHaveClass('ui-field-control--sm')
  })
})

describe('dependent density inheritance', () => {
  const schema = z.object({
    enabled: z.boolean(),
    note: z.string().optional(),
  })

  it('inherits parent comfortable density instead of forcing compact', () => {
    const fields: FormItem[] = [
      {
        kind: 'dependent',
        controller: {
          type: 'switch',
          name: 'enabled',
          label: 'Enable',
          defaultValue: true,
        },
        dependents: {
          fields: [{ type: 'text', name: 'note', label: 'Note' }],
        },
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        onSubmit={() => undefined}
        defaultValues={{ enabled: true }}
      />,
    )

    const dependent = container.querySelector('[data-field-dependent]')
    expect(dependent).toHaveClass(resolveDependentSectionStackClasses('comfortable'))
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveClass('ui-field-control--md')
  })
})

describe('controlSizeOverride escape hatch', () => {
  const schema = z.object({ title: z.string(), subtitle: z.string() })

  it('changes control size without changing sibling field rhythm', () => {
    const fields: FormItem[] = [
      {
        type: 'text',
        name: 'title',
        label: 'Title',
        controlSizeOverride: 'lg',
      },
      { type: 'text', name: 'subtitle', label: 'Subtitle' },
    ]

    render(<Form schema={schema} fields={fields} onSubmit={() => undefined} />)

    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveClass('ui-field-control--lg')
    expect(screen.getByRole('textbox', { name: 'Subtitle' })).toHaveClass('ui-field-control--md')
    expect(screen.getByLabelText('Subtitle').closest('.gap-6')).toBeInTheDocument()
    expect(screen.getByText('Title').closest('[data-field-presentation-size]')).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )
  })
})

describe('FormSectionProvider density', () => {
  it('documents density-only provider props', () => {
    const props: FormSectionProviderProps = {
      density: 'compact',
      children: null,
    }
    expect(props.density).toBe('compact')
  })
})

function legendTitleNode(label: string): HTMLElement {
  const visibleHeader = screen.queryByText(label, { selector: '[aria-hidden="true"]' })
  if (visibleHeader) {
    return visibleHeader
  }

  const namedGroup = screen.queryByRole('group', { name: new RegExp(label, 'i') })
  const legend = namedGroup?.querySelector('legend')
  if (legend?.textContent?.includes(label)) {
    return legend
  }

  const labelEl = screen.getByText(label, { selector: 'legend, .ui-field-legend' })
  return (labelEl.closest(
    '.ui-field-legend--section, .ui-field-legend--subsection, .ui-field-legend--section--compact, .ui-field-legend--subsection--compact, [data-field-presentation-size]',
  ) ?? labelEl) as HTMLElement
}

function expectLegendPresentationSize(label: string, size: 'sm' | 'md') {
  expect(legendTitleNode(label)).toHaveAttribute('data-field-presentation-size', size)
}

function expectLegendCompact(label: string) {
  expect(legendTitleNode(label).className).toMatch(
    /ui-field-legend--(?:section|subsection)--compact/,
  )
}

describe('group provider ownership', () => {
  const schema = z.object({
    outer: z.string(),
    inner: z.string(),
  })

  const groupFields: FormItem[] = [
    {
      kind: 'group',
      heading: { label: 'Comfortable outer' },
      fields: [
        { type: 'text', name: 'outer', label: 'Outer field' },
        {
          kind: 'group',
          heading: { label: 'Compact inner' },
          density: 'compact',
          fields: [{ type: 'text', name: 'inner', label: 'Inner field' }],
        },
      ],
    },
  ]

  it('styles group legend and fields from explicit group density', () => {
    render(<Form schema={schema} fields={groupFields} onSubmit={() => undefined} />)

    expect(screen.getByRole('textbox', { name: 'Outer field' })).toHaveClass('ui-field-control--md')
    expect(screen.getByRole('textbox', { name: 'Inner field' })).toHaveClass('ui-field-control--sm')
    expectLegendCompact('Compact inner')
    expect(legendTitleNode('Comfortable outer').className).not.toMatch(/--compact/)
  })
})

describe('array presentation vs body providers', () => {
  const schema = z.object({
    tags: z.array(z.object({ name: z.string() })),
    aligned: z.array(z.object({ name: z.string() })),
  })

  it('keeps parent-density legend with compact item fields when density is omitted', () => {
    const fields: FormItem[] = [
      {
        kind: 'array',
        name: 'tags',
        heading: { label: 'Tags' },
        fields: [{ type: 'text', name: 'name', label: 'Tag' }],
        addAction: { label: 'Add tag' },
      },
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ tags: [{ name: '' }] }}
        onSubmit={() => undefined}
      />,
    )

    expectLegendPresentationSize('Tags', 'md')
    expect(screen.getByRole('textbox', { name: 'Tag' })).toHaveClass('ui-field-control--sm')
  })

  it('aligns legend and item fields when array density is explicit', () => {
    const fields: FormItem[] = [
      {
        kind: 'array',
        name: 'aligned',
        density: 'compact',
        heading: { label: 'Aligned' },
        fields: [{ type: 'text', name: 'name', label: 'Aligned tag' }],
        addAction: { label: 'Add aligned' },
      },
    ]

    const alignedSchema = z.object({ aligned: schema.shape.aligned })

    render(
      <Form
        schema={alignedSchema}
        fields={fields}
        defaultValues={{ aligned: [{ name: '' }] }}
        onSubmit={() => undefined}
      />,
    )

    expectLegendPresentationSize('Aligned', 'sm')
    expect(screen.getByRole('textbox', { name: 'Aligned tag' })).toHaveClass('ui-field-control--sm')
  })
})

describe('optional disclosure group context', () => {
  const optionalGroup: FormItem = {
    kind: 'group',
    name: 'bonus',
    heading: { label: 'Bonus' },
    density: 'compact',
    optionalDisclosure: {
      intent: 'add',
      addLabel: 'Add bonus',
      removeLabel: 'Remove bonus',
    },
    fields: [{ type: 'text', name: 'amount', label: 'Amount' }],
  }

  it('matches collapsed add control and open legend to group density', async () => {
    const user = userEvent.setup()

    function Harness() {
      const form = useForm({ defaultValues: {} })
      return (
        <FormProvider {...form}>
          <FormItems items={[optionalGroup]} idPrefix="bonus" />
        </FormProvider>
      )
    }

    render(<Harness />)
    const add = screen.getByRole('button', { name: 'Add bonus' })
    expect(add.className).toContain('ui-button--sm')
    await user.click(add)
    expectLegendCompact('Bonus')
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveClass('ui-field-control--sm')
  })
})

describe('schema control parity matrix', () => {
  const paritySchema = z.object({
    registered: z.string(),
    controlSlot: z.string(),
    groupSlotText: z.string(),
    nestedInSlot: z.string().optional(),
    effectSeed: z.string().optional(),
    compactSibling: z.array(z.object({ itemName: z.string() })),
  })

  it.each(['comfortable', 'compact'] as const)(
    'aligns registered, control, and group slot fields at %s density',
    async (density) => {
      render(
        <Form
          schema={paritySchema}
          fields={buildParityMatrixFields()}
          density={density}
          defaultValues={{ compactSibling: [{ itemName: '' }] }}
          onSubmit={() => undefined}
        />,
      )

      expectSchemaControlParity('Registered text', density)
      expectSchemaControlParity('Control slot', density)
      expectSchemaControlParity('Group slot text', density)

      expect(screen.getByRole('textbox', { name: 'Nested in slot group' })).toHaveClass(
        'ui-field-control--sm',
      )
      expect(screen.getByRole('textbox', { name: 'Registered text' })).toHaveClass(
        density === 'comfortable' ? 'ui-field-control--md' : 'ui-field-control--sm',
      )

      expect(screen.getByRole('textbox', { name: 'Array item field' })).toHaveClass(
        'ui-field-control--sm',
      )

      expectSlotSectionContextParity('parity-content-slot', density)
      expect(screen.getByText('Read-only content slot body')).toBeInTheDocument()

      expectSlotSectionContextParity('parity-effect-slot', density)
      await waitFor(() => {
        expect(screen.getByTestId('parity-effect-slot')).toHaveAttribute('data-effect-seed', 'done')
      })
    },
  )
})

describe('live density inheritance', () => {
  const liveFields: FormItem[] = [
    {
      kind: 'group',
      heading: { label: 'Notes' },
      fields: [{ type: 'text', name: 'note', label: 'Note' }],
    },
  ]

  it('updates mounted legend and fields when provider density changes', () => {
    function Harness({ density }: { density: 'comfortable' | 'compact' }) {
      const form = useForm({ defaultValues: { note: '' } })
      return (
        <FormProvider {...form}>
          <FormSectionProvider density={density}>
            <FormItems items={liveFields} idPrefix="live" />
          </FormSectionProvider>
        </FormProvider>
      )
    }

    const { rerender } = render(<Harness density="comfortable" />)
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveClass('ui-field-control--md')
    expect(legendTitleNode('Notes').className).not.toMatch(/--compact/)

    rerender(<Harness density="compact" />)
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveClass('ui-field-control--sm')
    expectLegendCompact('Notes')
  })
})
