import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useFormContext } from 'react-hook-form'
import { z } from 'zod'
import { addCustomRefinementIssue } from '@rpg/contracts'

import { InlineSentenceField } from '../../../../components/field/inline-sentence-field/inline-sentence-field.client'
import { Form } from '../../../shells/form.client'
import type { FormItem } from '../../../field-config'
import { useFormBodyUnsaved } from '../../../session/form-session-baseline.client'

function RaiseFeatureLevelButton() {
  const form = useFormContext()
  return (
    <button
      type="button"
      onClick={() =>
        form.setValue('features.0.level', '6', { shouldDirty: true, shouldValidate: true })
      }
    >
      Raise level
    </button>
  )
}

const selectOnlySchema = z.object({
  unlockLevel: z.string(),
})

const countAndSelectSchema = z.object({
  choose: z.number(),
  poolSource: z.enum(['filtered', 'explicit']),
})

const countAndChipsSchema = z.object({
  choose: z.number(),
  skills: z.array(z.string()),
})

describe('InlineSentenceField form integration', () => {
  it('late-registers an authored bound default without marking the body unsaved', async () => {
    const user = userEvent.setup()
    const schema = z.object({
      bonus: z.number().optional(),
    })

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'bonusSentence',
        label: 'Bonus',
        labelVisibility: 'srOnly',
        segments: [
          { kind: 'text', value: 'Gain', tone: 'label' },
          { kind: 'number', name: 'bonus', min: 0, defaultValue: 2 },
        ],
      },
    ]

    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
    }

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{}}
        onSubmit={vi.fn()}
        footer={<Probe />}
      />,
    )

    const bonus = await screen.findByRole('spinbutton', { name: /bonus/i })

    await waitFor(() => {
      expect(document.querySelector('[data-dirty]')?.getAttribute('data-dirty')).toBe('false')
    })

    await user.clear(bonus)
    await user.type(bonus, '3')

    await waitFor(() => {
      expect(document.querySelector('[data-dirty]')?.getAttribute('data-dirty')).toBe('true')
    })
  })

  it('submits a select-only inline sentence', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'unlockLevel',
        label: 'Granted at',
        labelVisibility: 'srOnly',
        segments: [
          { kind: 'text', value: 'Granted at', tone: 'label' },
          {
            kind: 'select',
            name: 'unlockLevel',
            options: [
              { value: 'default', label: 'When feature is gained' },
              { value: '4', label: 'Level 4' },
            ],
            width: 'lg',
            defaultValue: 'default',
          },
        ],
      },
    ]

    render(
      <Form
        schema={selectOnlySchema}
        fields={fields}
        defaultValues={{ unlockLevel: 'default' }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ unlockLevel: 'default' }, expect.anything())
  })

  it('shows a default placeholder on select-only inline sentences', () => {
    render(
      <Form
        schema={selectOnlySchema}
        fields={[
          {
            type: 'inlineSentence',
            name: 'unlockLevel',
            label: 'Granted at',
            labelVisibility: 'srOnly',
            segments: [
              { kind: 'text', value: 'Granted at', tone: 'label' },
              {
                kind: 'select',
                name: 'unlockLevel',
                options: [{ value: 'default', label: 'When feature is gained' }],
              },
            ],
          },
        ]}
        defaultValues={{}}
        onSubmit={vi.fn()}
        footer={null}
      />,
    )

    expect(screen.getByRole('combobox')).toHaveTextContent('Choose a granted at…')
  })

  it('keeps prose-length select triggers on the inline row', () => {
    const { container } = render(
      <InlineSentenceField
        id="unlock-level"
        label="Granted at"
        labelVisibility="srOnly"
        segments={[
          { kind: 'text', value: 'Granted at', tone: 'label' },
          {
            kind: 'select',
            name: 'unlockLevel',
            options: [{ value: 'default', label: 'When feature is gained' }],
          },
        ]}
        controls={[
          {
            kind: 'select',
            id: 'unlock-level-select',
            name: 'unlockLevel',
            value: 'default',
            options: [{ value: 'default', label: 'When feature is gained' }],
            ariaLabel: 'Granted at',
          },
        ]}
      />,
    )

    const trigger = container.querySelector('#unlock-level-select')
    expect(trigger).toHaveClass('w-fit', 'shrink-0')
    expect(trigger).not.toHaveClass('w-full')
  })

  it('applies segment width tokens to prose-length select triggers', () => {
    const { container } = render(
      <InlineSentenceField
        id="unlock-level"
        label="Granted at"
        labelVisibility="srOnly"
        segments={[
          { kind: 'text', value: 'Granted at', tone: 'label' },
          {
            kind: 'select',
            name: 'unlockLevel',
            options: [{ value: 'default', label: 'When feature is gained' }],
            width: 'lg',
          },
        ]}
        controls={[
          {
            kind: 'select',
            id: 'unlock-level-select',
            name: 'unlockLevel',
            value: 'default',
            options: [{ value: 'default', label: 'When feature is gained' }],
            width: 'lg',
            ariaLabel: 'Granted at',
          },
        ]}
      />,
    )

    const trigger = container.querySelector('#unlock-level-select')
    expect(trigger).toHaveClass('ui-field-control--width-lg', 'w-48', 'shrink-0')
  })

  it('submits count and trailing select values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'choose',
        label: 'Choice count',
        labelVisibility: 'srOnly',
        segments: [
          { kind: 'text', value: 'Character chooses', tone: 'label' },
          { kind: 'number', name: 'choose', min: 1, defaultValue: 1 },
          { kind: 'text', value: 'item(s) from', tone: 'label' },
          {
            kind: 'select',
            name: 'poolSource',
            options: [
              { value: 'filtered', label: 'A category of equipment' },
              { value: 'explicit', label: 'A list of specific items' },
            ],
            defaultValue: 'filtered',
            ariaLabel: 'Pool source',
          },
        ],
      },
    ]

    render(
      <Form
        schema={countAndSelectSchema}
        fields={fields}
        defaultValues={{ choose: 1, poolSource: 'filtered' }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ choose: 1, poolSource: 'filtered' }, expect.anything())
  })

  it('submits count and below chips values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'skills',
        label: 'Skills',
        labelVisibility: 'srOnly',
        segments: [
          { kind: 'text', value: 'Choose', tone: 'label' },
          { kind: 'number', name: 'choose', min: 0, defaultValue: 1 },
          { kind: 'text', value: 'skills from:', tone: 'label' },
        ],
        below: {
          kind: 'chips',
          name: 'skills',
          options: [
            { value: 'athletics', label: 'Athletics' },
            { value: 'stealth', label: 'Stealth' },
          ],
        },
      },
    ]

    render(
      <Form
        schema={countAndChipsSchema}
        fields={fields}
        defaultValues={{ choose: 1, skills: ['athletics'] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ choose: 1, skills: ['athletics'] }, expect.anything())
  })

  it('hides bound segments when segment visibility is false', () => {
    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'movement',
        label: 'Movement',
        labelVisibility: 'srOnly',
        segments: [
          {
            kind: 'select',
            name: 'movementOperation',
            options: [
              { value: 'increase', label: 'increases by' },
              { value: 'set', label: 'is' },
            ],
            defaultValue: 'increase',
          },
          {
            kind: 'select',
            name: 'movementFeet',
            options: [{ value: '5', label: '+5 ft' }],
            defaultValue: '5',
            visibility: {
              dependsOn: ['movementOperation'],
              visibleWhen: (watched) => watched['movementOperation'] === 'increase',
            },
          },
          {
            kind: 'select',
            name: 'movementFeet',
            options: [{ value: '30', label: '30 ft' }],
            defaultValue: '30',
            visibility: {
              dependsOn: ['movementOperation'],
              visibleWhen: (watched) => watched['movementOperation'] === 'set',
            },
          },
        ],
      },
    ]

    render(
      <Form
        schema={z.object({
          movementOperation: z.string(),
          movementFeet: z.string().optional(),
        })}
        fields={fields}
        defaultValues={{ movementOperation: 'increase', movementFeet: '5' }}
        onSubmit={vi.fn()}
        footer={null}
      />,
    )

    expect(screen.getAllByRole('combobox')).toHaveLength(2)
  })

  it('renders numeric select values stored as numbers', () => {
    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'roll',
        label: 'Roll',
        segments: [
          {
            kind: 'select',
            name: 'roll.dice.faces',
            options: [
              { value: '6', label: '6' },
              { value: '10', label: '10' },
            ],
            digits: 3,
            ariaLabel: 'Die faces',
          },
        ],
      },
    ]

    render(
      <Form
        schema={z.object({
          roll: z.object({
            dice: z.object({ faces: z.number() }),
          }),
        })}
        fields={fields}
        defaultValues={{ roll: { dice: { faces: 10 } } }}
        onSubmit={vi.fn()}
        footer={null}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Die faces' })).toHaveTextContent('10')
  })

  it('resolves parent-relative options and snaps invalid unlock values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const schema = z.object({
      features: z.array(
        z.object({
          level: z.coerce.number(),
          grants: z.array(
            z.object({
              unlockLevel: z.union([z.literal('default'), z.coerce.number()]),
            }),
          ),
        }),
      ),
    })

    const fields: FormItem[] = [
      {
        kind: 'array',
        name: 'features',
        fields: [
          {
            type: 'select',
            name: 'level',
            label: 'Level',
            options: [
              { value: '3', label: 'Level 3' },
              { value: '6', label: 'Level 6' },
            ],
          },
          {
            kind: 'array',
            name: 'grants',
            fields: [
              {
                type: 'inlineSentence',
                name: 'unlockLevel',
                label: 'Granted at',
                optionsResolve: {
                  dependsOn: ['../../level'],
                  optionsWhen: (values) => {
                    const parentLevel = Number(values['../../level'])
                    const defaultOption = {
                      value: 'default',
                      label: `when feature is gained (level ${parentLevel})`,
                    }
                    const laterLevels = [
                      { value: '5', label: 'at level 5' },
                      { value: '7', label: 'at level 7' },
                    ].filter((option) => Number(option.value) > parentLevel)

                    return [defaultOption, ...laterLevels]
                  },
                },
                segments: [
                  {
                    kind: 'select',
                    name: 'unlockLevel',
                    options: [
                      { value: 'default', label: 'when feature is gained' },
                      { value: '5', label: 'at level 5' },
                      { value: '7', label: 'at level 7' },
                    ],
                    defaultValue: 'default',
                  },
                ],
              },
            ],
          },
        ],
      },
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{
          features: [{ level: '3', grants: [{ unlockLevel: '5' }] }],
        }}
        onSubmit={onSubmit}
        footer={
          <>
            <RaiseFeatureLevelButton />
            <button type="submit">Save</button>
          </>
        }
      />,
    )

    const unlockTrigger = screen.getByRole('combobox', { name: 'Granted at' })
    expect(unlockTrigger).toHaveTextContent('at level 5')

    await user.click(screen.getByRole('button', { name: 'Raise level' }))

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Granted at' })).toHaveTextContent(
        'when feature is gained (level 6)',
      )
    })

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith(
      { features: [{ level: 6, grants: [{ unlockLevel: 'default' }] }] },
      expect.anything(),
    )
  })

  it('surfaces bound select validation from submit errors', async () => {
    const user = userEvent.setup()

    const schema = z
      .object({
        movementOperation: z.string(),
        movementFeet: z.string().optional(),
      })
      .superRefine((row, ctx) => {
        if (row.movementFeet === undefined || row.movementFeet === '') {
          addCustomRefinementIssue(ctx, 'Movement speed is required.', ['movementFeet'])
        }
      })

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'movement',
        label: 'Movement',
        labelVisibility: 'srOnly',
        segments: [
          {
            kind: 'select',
            name: 'movementOperation',
            options: [{ value: 'increase', label: 'increases by' }],
            defaultValue: 'increase',
          },
          {
            kind: 'select',
            name: 'movementFeet',
            options: [{ value: '5', label: '+5 ft' }],
            ariaLabel: 'Movement speed',
          },
        ],
      },
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ movementOperation: 'increase' }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByText('Movement speed is required.')).toBeInTheDocument()
    })
    expect(screen.getByRole('combobox', { name: 'Movement speed' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('submits joined-pair select + label segments with numeric select values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const schema = z.object({
      feet: z.number(),
    })

    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'speed',
        label: 'Speed',
        labelVisibility: 'srOnly',
        segments: [
          {
            kind: 'joinedPair',
            label: 'Speed',
            labelVisibility: 'visible',
            ariaLabel: 'Speed',
            start: {
              kind: 'select',
              name: 'feet',
              options: [
                { value: 30, label: '30' },
                { value: 40, label: '40' },
              ],
              defaultValue: 30,
              digits: 3,
              ariaLabel: 'Speed value',
            },
            end: {
              kind: 'label',
              text: 'ft.',
              ariaLabel: 'Speed unit',
            },
          },
        ],
      },
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ feet: 30 }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    const speedLabels = screen.getAllByText('Speed')
    expect(speedLabels.some((node) => node.closest('legend') == null)).toBe(true)
    expect(screen.getByRole('combobox', { name: 'Speed value' })).toHaveTextContent('30')
    expect(screen.getByText('ft.')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Speed unit' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ feet: 30 }, expect.anything())
  })

  it('renders derived metadata below inline sentence fieldset controls', () => {
    const fields: FormItem[] = [
      {
        type: 'inlineSentence',
        name: 'choose',
        label: 'Choose',
        labelVisibility: 'srOnly',
        segments: [{ kind: 'number', name: 'choose', defaultValue: 2, min: 1 }],
        derivedMeta: {
          dependsOn: ['choose'],
          metaWhen: (values) => ({
            rows: [{ value: `Count ${values.choose}` }],
          }),
        },
      },
    ]

    render(
      <Form
        schema={z.object({ choose: z.number() })}
        fields={fields}
        defaultValues={{ choose: 2 }}
        onSubmit={vi.fn()}
        footer={null}
      />,
    )

    expect(screen.getByText('Count 2')).toBeInTheDocument()
  })
})
