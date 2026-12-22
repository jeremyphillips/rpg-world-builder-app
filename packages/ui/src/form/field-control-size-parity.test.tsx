import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { z } from 'zod'

import { FieldGroup } from '../components/field/groups/field-group.client'
import { Field } from '../components/field/anatomy/field.client'
import { Input } from '../components/field/primitives/input/input.client'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/field/primitives/select/select.client'
import type { FormItem } from './field-config'
import { DEFAULT_FIELD_SIZE } from '../components/field/anatomy/field-sizing.variants'
import { Form } from './shells/form.client'
import { FormSectionProvider } from './context/form-section.context'
import { FormItems } from './containers/form-items.client'
import { FormProvider, useForm } from 'react-hook-form'
import { useFieldControlProps } from './hooks/use-field-control-props.client'

function CompactStandaloneHarness() {
  return (
    <FormSectionProvider density="compact">
      <div className="flex flex-col gap-4">
        <Input aria-label="Standalone input" />
        <Select>
          <SelectTrigger aria-label="Standalone select">
            <SelectValue placeholder="Pick" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">A</SelectItem>
          </SelectContent>
        </Select>
        <FieldGroup legend="Toolbar group">
          <Input aria-label="Chrome input" />
        </FieldGroup>
      </div>
    </FormSectionProvider>
  )
}

function SlotWithWrongSizeProp() {
  const { controlSize: _controlSize, ...controlProps } = useFieldControlProps()
  return <Input {...controlProps} size="lg" aria-label="Slot override try" />
}

describe('field control size parity', () => {
  it('exports DEFAULT_FIELD_SIZE as md', () => {
    expect(DEFAULT_FIELD_SIZE).toBe('md')
  })

  it('keeps standalone primitives on DEFAULT_FIELD_SIZE inside a compact form', () => {
    render(<CompactStandaloneHarness />)
    expect(screen.getByRole('textbox', { name: 'Standalone input' })).toHaveClass(
      'ui-field-control--md',
    )
    expect(screen.getByRole('combobox', { name: 'Standalone select' })).toHaveClass(
      'ui-field-control--md',
    )
    expect(screen.getByRole('textbox', { name: 'Chrome input' })).toHaveClass(
      'ui-field-control--md',
    )
  })

  it('ignores explicit primitive size prop under Field.Root', () => {
    render(
      <Field.Root size="md" controlSize="sm">
        <Field.Control>
          <Input size="lg" aria-label="Nested input" />
        </Field.Control>
      </Field.Root>,
    )
    expect(screen.getByRole('textbox', { name: 'Nested input' })).toHaveClass(
      'ui-field-control--sm',
    )
    expect(screen.getByRole('textbox', { name: 'Nested input' })).not.toHaveClass(
      'ui-field-control--lg',
    )
  })

  it('isolates nested Field.Root control sizes', () => {
    render(
      <Field.Root size="md" controlSize="md" name="outer">
        <Field.Control>
          <Input aria-label="Outer control" />
        </Field.Control>
        <Field.Root size="sm" controlSize="lg" name="inner">
          <Field.Control>
            <Input aria-label="Inner control" />
          </Field.Control>
        </Field.Root>
      </Field.Root>,
    )
    expect(screen.getByRole('textbox', { name: 'Outer control' })).toHaveClass(
      'ui-field-control--md',
    )
    expect(screen.getByRole('textbox', { name: 'Inner control' })).toHaveClass(
      'ui-field-control--lg',
    )
  })

  it('slot widget cannot outrank Field.Root controlSize via size prop', () => {
    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'control',
        name: 'noteSlot',
        boundNames: ['note'],
        heading: { label: 'Note' },
        render: () => <SlotWithWrongSizeProp />,
      },
    ]

    function Harness() {
      const form = useForm({ defaultValues: { note: '' } })
      return (
        <FormProvider {...form}>
          <FormSectionProvider density="compact">
            <FormItems items={fields} idPrefix="slot" />
          </FormSectionProvider>
        </FormProvider>
      )
    }

    render(<Harness />)
    expect(screen.getByRole('textbox', { name: 'Slot override try' })).toHaveClass(
      'ui-field-control--sm',
    )
  })

  it('controlSizeOverride changes control only while presentation stays on section density', () => {
    const schema = z.object({ title: z.string(), subtitle: z.string() })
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
    expect(screen.getByText('Title').closest('[data-field-presentation-size]')).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )
    expect(screen.getByRole('textbox', { name: 'Subtitle' })).toHaveClass('ui-field-control--md')
  })
})
