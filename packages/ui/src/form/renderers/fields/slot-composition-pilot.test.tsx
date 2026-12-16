import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useFormContext } from 'react-hook-form'
import { useEffect } from 'react'
import { z } from 'zod'

import { Input } from '../../../components/field/primitives/input/input.client'
import { Form, useFieldControlProps, type FormItem } from '../../index'

function labelToControlDistance(label: string): number {
  const labelNode = screen.getByText(label)
  const participant =
    labelNode.closest('[data-field-row-participant]') ?? labelNode.closest('.ui-field')
  const controlRegion = participant?.querySelector(
    '[data-field-control-region]',
  ) as HTMLElement | null
  if (!participant || !controlRegion) return NaN
  const headingRegion =
    participant.querySelector('[data-field-heading-region]') ??
    labelNode.closest('[data-field-label-region]')
  const labelBottom = (headingRegion ?? labelNode).getBoundingClientRect().bottom
  const controlTop = controlRegion.getBoundingClientRect().top
  return Math.round(controlTop - labelBottom)
}

function PilotTextControlSlot() {
  const { register } = useFormContext<{ title: string }>()
  const { controlSize, ...controlProps } = useFieldControlProps()
  return (
    <Input
      {...register('title')}
      {...controlProps}
      size={controlSize}
      aria-invalid={controlProps['aria-invalid']}
    />
  )
}

function SyncEffectSlot() {
  const { setValue } = useFormContext<{ flag: boolean; seeded?: string }>()
  useEffect(() => {
    setValue('seeded', 'synced', { shouldDirty: true })
  }, [setValue])
  return null
}

const schema = z.object({
  baseline: z.string().min(1, 'Required'),
  title: z.string().min(1, 'Required'),
  peer: z.string().optional(),
  normal: z.string().optional(),
  long: z.string().optional(),
  flag: z.boolean().optional(),
  seeded: z.string().optional(),
  preview: z.string().optional(),
})

type Values = z.infer<typeof schema>

describe('slot composition pilot (FC-P3)', () => {
  it('matches label→control distance for text, control slot, and group row first field', () => {
    const fields: FormItem[] = [
      { type: 'text', name: 'baseline', label: 'Baseline text', required: true },
      {
        kind: 'slot',
        composition: 'control',
        name: 'titleControl',
        boundNames: ['title'],
        heading: { label: 'Control slot' },
        required: true,
        render: () => <PilotTextControlSlot />,
      },
      {
        kind: 'row',
        fields: [
          { type: 'text', name: 'peer', label: 'Peer', width: '1/3' },
          {
            kind: 'slot',
            composition: 'group',
            name: 'rangeCluster',
            width: '2/3',
            items: [
              { type: 'text', name: 'normal', label: 'Normal', width: 'auto' },
              { type: 'text', name: 'long', label: 'Long', width: 'auto' },
            ],
          },
        ],
      },
    ]

    render(
      <Form<Values>
        id="pilot-parity"
        schema={schema}
        fields={fields}
        defaultValues={{ baseline: '', title: '', normal: '', long: '' }}
        onSubmit={vi.fn()}
        density="comfortable"
      />,
    )

    const baselineGap = labelToControlDistance('Baseline text')
    const controlGap = labelToControlDistance('Control slot')
    const groupGap = labelToControlDistance('Normal')

    expect(baselineGap).toBe(controlGap)
    expect(baselineGap).toBe(groupGap)
  })

  it('renders content slots without a field heading region', () => {
    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'content',
        name: 'preview',
        render: () => <p>Preview body</p>,
      },
    ]

    const { container } = render(
      <Form<Values> schema={schema} fields={fields} defaultValues={{}} onSubmit={vi.fn()} />,
    )

    expect(screen.getByText('Preview body')).toBeInTheDocument()
    expect(container.querySelector('.ui-field__heading')).toBeNull()
  })

  it('mounts effect slots without adding a stack child and still syncs values', () => {
    function SeededReadout() {
      const { watch } = useFormContext<Values>()
      return <span data-testid="seeded">{watch('seeded') ?? ''}</span>
    }

    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'effect',
        name: 'sync',
        render: () => <SyncEffectSlot />,
      },
      { type: 'text', name: 'baseline', label: 'Baseline' },
      {
        kind: 'slot',
        composition: 'content',
        name: 'seededReadout',
        render: () => <SeededReadout />,
      },
    ]

    const { container } = render(
      <Form<Values>
        schema={schema}
        fields={fields}
        defaultValues={{ flag: true }}
        onSubmit={vi.fn()}
      />,
    )

    const stack = container.querySelector('form > div.flex.flex-col')
    expect(stack?.children.length).toBe(2)
    expect(screen.getByTestId('seeded')).toHaveTextContent('synced')
  })

  it('forwards useFieldControlProps id, focus, and disabled on control slots', async () => {
    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'control',
        name: 'title',
        boundNames: ['title'],
        heading: { label: 'Title' },
        required: true,
        render: () => <PilotTextControlSlot />,
      },
    ]

    const { rerender } = render(
      <Form<Values>
        id="pilot-control"
        schema={schema}
        fields={fields}
        defaultValues={{ title: '' }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Submit</button>}
      />,
    )

    const control = screen.getByRole('textbox', { name: 'Title' })
    expect(control.id).toBe('pilot-control-title')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(control).toHaveFocus()

    rerender(
      <Form<Values>
        id="pilot-control"
        schema={schema}
        fields={[
          {
            kind: 'slot',
            composition: 'control',
            name: 'title',
            boundNames: ['title'],
            heading: { label: 'Title' },
            required: true,
            disabled: true,
            render: () => <PilotTextControlSlot />,
          },
        ]}
        defaultValues={{ title: '' }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Submit</button>}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Title' })).toBeDisabled()
  })
})
