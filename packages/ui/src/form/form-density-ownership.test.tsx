import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'

import { resolveDependentSectionStackClasses } from '../components/ui/field-dependent.variants'
import { FormFieldStack } from './containers/form-field-stack.client'
import type { FormItem } from './field-config'
import { Form } from './shells/form.client'
import type { FormSectionProviderProps } from './context/form-section.context'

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
    // Compact anatomy uses region-owned 4px padding (ui-field-label-region--sm), not Root stack gap.
    const fieldRoot = screen.getByLabelText('Name').closest('[data-field-anatomy]')
    const labelRegionClass = fieldRoot?.querySelector('[data-field-label-region]')?.className ?? ''
    expect(labelRegionClass).toContain('ui-field-label-region--sm')
    expect(labelRegionClass).toContain('ui-field-label-region')
  })

  it('Form defaults to comfortable density', () => {
    render(<Form schema={schema} fields={fields} onSubmit={() => undefined} />)
    expect(screen.getByLabelText('Name').closest('.gap-6')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveClass('ui-field-control--md')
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
