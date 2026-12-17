import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { z } from 'zod'

import { Form, type FormItem } from '../../../../form/index'
import { FieldDerivedMetaProvider } from '../field-derived-meta-context.client'
import { Field } from '../field.client'
import { FieldLayout } from '../field-layout'

describe('FieldLayout stability reservation spacing', () => {
  it('mounts the message region after the control track when meta is empty', () => {
    const Probe = () => {
      const form = useForm()
      return (
        <FormProvider {...form}>
          <FieldDerivedMetaProvider reserveSpace>
            <Field.Root id="probe" anatomy size="md">
              <FieldLayout
                label="Hit dice"
                labelVisibility="srOnly"
                control={<input aria-label="Hit dice count" />}
                controlBand="content-sized"
                wrapControl={false}
              />
            </Field.Root>
          </FieldDerivedMetaProvider>
        </FormProvider>
      )
    }
    const { container } = render(<Probe />)
    const root = container.querySelector('.ui-field') as HTMLElement
    const message = root.querySelector('[data-field-message-region]') as HTMLElement
    const control = root.querySelector('[data-field-control-region]')
    expect(message).not.toBeNull()
    expect(control?.nextElementSibling).toBe(message)
    expect(message.querySelector('.ui-field-derived-meta--reserve')).not.toBeNull()
  })

  it('mounts the message region for inlineSentence reserveSpace fields', () => {
    const schema = z.object({ hitDiceCount: z.number(), hitDiceFaces: z.string() })
    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'hitDiceFaces',
        label: 'Hit dice',
        labelVisibility: 'srOnly',
        derivedMeta: { reserveSpace: true, dependsOn: ['hitDiceFaces'], metaWhen: () => undefined },
        segments: [
          {
            kind: 'number',
            name: 'hitDiceCount',
            min: 1,
            digits: 2,
            ariaLabel: 'Hit dice count',
          },
          { kind: 'text', value: 'd', tone: 'mono' },
          {
            kind: 'select',
            name: 'hitDiceFaces',
            options: [{ value: '8', label: '8' }],
            digits: 2,
            width: 'xs',
            ariaLabel: 'Die faces',
          },
        ],
      },
    ]
    render(
      <Form
        id="reserve"
        schema={schema}
        fields={fields}
        defaultValues={{ hitDiceCount: 1, hitDiceFaces: '8' }}
        onSubmit={() => undefined}
        density="comfortable"
      />,
    )
    const input = screen.getByLabelText('Hit dice count')
    const fieldRoot = input.closest('.ui-field') as HTMLElement
    const control = fieldRoot.querySelector('[data-field-control-region]')
    const message = fieldRoot.querySelector('[data-field-message-region]') as HTMLElement
    expect(control?.nextElementSibling).toBe(message)
  })
})
