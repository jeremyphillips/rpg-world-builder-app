import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { z } from 'zod'

import { Form } from '../shells/form.client'
import type { FormItem } from '../field-config'

const schema = z.object({
  savingThrows: z.array(z.string()),
  armor: z.array(z.string()),
  toolCategories: z.array(z.string()),
  tools: z.array(z.string()).optional(),
  weaponMode: z.string().optional(),
  weaponCats: z.array(z.string()).optional(),
  note: z.string().optional(),
})

describe('group field container', () => {
  it('wraps a top-level group fieldset in one shared field container', () => {
    const fields: FormItem[] = [
      {
        kind: 'group',
        heading: { label: 'Defenses', hint: 'Saving throws and armor training.' },
        fields: [
          {
            type: 'chips',
            name: 'savingThrows',
            label: 'Saving throws',
            options: [
              { label: 'Strength', value: 'str' },
              { label: 'Dexterity', value: 'dex' },
            ],
          },
          {
            type: 'chips',
            name: 'armor',
            label: 'Armor training',
            options: [
              { label: 'Light', value: 'light' },
              { label: 'Medium', value: 'medium' },
            ],
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ savingThrows: [], armor: [] }}
        onSubmit={vi.fn()}
      />,
    )

    expect(container.querySelectorAll('.bg-field-container')).toHaveLength(1)
    const shell = container.querySelector('.bg-field-container')
    expect(shell).toBeInstanceOf(HTMLElement)
    const fieldset = screen.getByRole('group', { name: /Defenses/ })
    expect(shell).toContainElement(fieldset)
    expect(fieldset).toHaveClass('ui-field-set')
    expect(fieldset).not.toHaveClass('ui-field-anatomy')
    const defensesGroup = screen.getByRole('group', { name: /Defenses/ })
    expect(shell).toContainElement(defensesGroup)
    expect(shell).toContainElement(
      screen.getByText('Defenses', { selector: '[aria-hidden="true"]' }),
    )
    expect(shell).toContainElement(screen.getByText('Saving throws and armor training.'))
    expect(shell).toContainElement(within(defensesGroup).getByText('Saving throws'))
    expect(shell).toContainElement(within(defensesGroup).getByText('Armor training'))
  })

  it('keeps nested groups inside the parent field container', () => {
    const fields: FormItem[] = [
      {
        kind: 'group',
        heading: { label: 'Granted skills & tools' },
        fields: [
          {
            type: 'chips',
            name: 'savingThrows',
            label: 'Granted skills',
            options: [{ label: 'Athletics', value: 'athletics' }],
          },
          {
            kind: 'group',
            heading: { label: 'Tools' },
            fields: [
              {
                type: 'chips',
                name: 'toolCategories',
                label: 'Tool categories',
                options: [{ label: 'Artisan', value: 'artisan' }],
              },
              {
                type: 'text',
                name: 'note',
                label: 'Specific tools',
              },
            ],
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ savingThrows: [], armor: [], toolCategories: [] }}
        onSubmit={vi.fn()}
      />,
    )

    expect(container.querySelectorAll('.bg-field-container')).toHaveLength(1)
    const shell = container.querySelector('.bg-field-container')
    const grantedGroup = screen.getByRole('group', { name: /Granted skills & tools/ })
    expect(shell).toContainElement(grantedGroup)
    expect(shell).toContainElement(within(grantedGroup).getByText('Granted skills'))
    expect(shell).toContainElement(screen.getByRole('group', { name: 'Tools' }))
    expect(shell).toContainElement(screen.getByLabelText('Specific tools'))
  })

  it('wraps a dependent inside a top-level group without a second field container', () => {
    const fields: FormItem[] = [
      {
        kind: 'group',
        heading: { label: 'Weapons' },
        fields: [
          {
            kind: 'dependent',
            controller: {
              type: 'radio',
              name: 'weaponMode',
              label: 'Weapon proficiency mode',
              options: [
                { label: 'Categories', value: 'categories' },
                { label: 'Individual', value: 'individual' },
              ],
              defaultValue: 'categories',
            },
            dependents: {
              fields: [
                {
                  type: 'chips',
                  name: 'weaponCats',
                  label: 'Weapon categories',
                  options: [{ label: 'Simple', value: 'simple' }],
                },
              ],
            },
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ savingThrows: [], armor: [], weaponMode: 'categories', weaponCats: [] }}
        onSubmit={vi.fn()}
      />,
    )

    expect(container.querySelectorAll('.bg-field-container')).toHaveLength(1)
    const shell = container.querySelector('.bg-field-container')
    const weaponsGroup = screen.getByRole('group', { name: 'Weapons' })
    expect(shell).toContainElement(weaponsGroup)
    expect(shell).toContainElement(within(weaponsGroup).getByText('Weapon proficiency mode'))
    expect(shell).toContainElement(within(weaponsGroup).getByText('Weapon categories'))
  })

  it('opts out of the shared group container with fieldChrome none', () => {
    const fields: FormItem[] = [
      {
        kind: 'group',
        heading: { label: 'Notes' },
        fieldChrome: { variant: 'none' },
        fields: [
          {
            type: 'text',
            name: 'note',
            label: 'Note',
            chrome: { variant: 'none' },
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ savingThrows: [], armor: [] }}
        onSubmit={vi.fn()}
      />,
    )

    expect(container.querySelector('.bg-field-container')).toBeNull()
    expect(screen.getByLabelText('Note')).toBeInTheDocument()
  })

  it('keeps summary-disclosure headers outside the field container', () => {
    const fields: FormItem[] = [
      {
        kind: 'group',
        id: 'availability',
        heading: { label: 'Campaign availability' },
        disclosure: {
          variant: 'inline',
          defaultOpen: true,
          openLabel: 'Change',
          closeLabel: 'Done',
          resolveSummary: () => ({ primary: 'Available' }),
        },
        fields: [
          {
            type: 'text',
            name: 'note',
            label: 'Note',
          },
        ],
      },
    ]

    const { container } = render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ savingThrows: [], armor: [] }}
        onSubmit={vi.fn()}
      />,
    )

    const shell = container.querySelector('.bg-field-container')
    expect(shell).toBeInstanceOf(HTMLElement)
    expect(shell).toContainElement(screen.getByLabelText('Note'))
    expect(shell).not.toContainElement(screen.getByText('Campaign availability'))
    expect(screen.getByRole('group', { name: /Campaign availability/ })).toContainElement(
      shell as HTMLElement,
    )
  })

  it.each(['comfortable', 'compact'] as const)(
    'wires headingScale field through group config at %s density',
    (density) => {
      const fields: FormItem[] = [
        {
          kind: 'group',
          heading: { label: 'Armor' },
          fields: [
            {
              kind: 'group',
              heading: { label: 'Advanced options', hint: 'Optional tuning.' },
              headingScale: 'field',
              fields: [{ type: 'text', name: 'note', label: 'Note' }],
            },
          ],
        },
      ]

      render(
        <Form
          schema={schema}
          density={density}
          fields={fields}
          defaultValues={{ note: '' }}
          onSubmit={vi.fn()}
        />,
      )

      const parentTitle = screen.getByText('Armor', { selector: '[aria-hidden="true"]' })
      expect(parentTitle).toHaveClass('ui-field-legend')
      expect(parentTitle).toHaveClass(
        density === 'compact' ? 'ui-field-legend--section--compact' : 'ui-field-legend--section',
      )
      const childTitle = screen
        .getByText('Advanced options', { selector: '[aria-hidden="true"]' })
        .closest('.ui-field-label')
      expect(childTitle).toHaveClass('ui-field-label', 'ui-field-label--copy')
      expect(childTitle).toHaveAttribute(
        'data-field-presentation-size',
        density === 'compact' ? 'sm' : 'md',
      )
      expect(childTitle?.className).not.toMatch(/ui-field-legend/)
      const description = screen.getByText('Optional tuning.')
      expect(description).toHaveClass('ui-field-hint')
      expect(description).toHaveAttribute(
        'data-field-presentation-size',
        density === 'compact' ? 'sm' : 'md',
      )
      expect(description).not.toHaveClass(
        'ui-field-description--subsection',
        'ui-field-description--compact',
      )
    },
  )
})
