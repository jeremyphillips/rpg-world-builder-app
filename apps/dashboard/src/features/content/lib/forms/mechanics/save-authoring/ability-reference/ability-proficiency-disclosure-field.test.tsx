import { Form, type FormItem } from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { abilityCalculationFields } from './ability-calculation-fields'
import { AbilityProficiencyDisclosureField } from './ability-proficiency-disclosure-field'

type HostValues = {
  challengeRating?: string
  abilityScores?: Record<string, number>
  proficient?: boolean
}

const proficiencySchema = z.object({
  challengeRating: z.string().optional(),
  proficient: z.boolean().optional(),
})

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
  }
})

function proficiencyContentField(name = 'proficient'): FormItem {
  return {
    kind: 'slot',
    composition: 'content',
    name,
    boundNames: [name],
    width: 'full',
    render: ({ idPrefix }) => (
      <AbilityProficiencyDisclosureField
        name={name}
        idPrefix={idPrefix}
        role="save-dc"
        context={{ kind: 'challenge-rating' }}
      />
    ),
  }
}

function ProficiencyHarness({
  defaults,
  formRef,
}: {
  defaults: HostValues
  formRef: { current: UseFormReturn<HostValues> | null }
}) {
  return (
    <Form
      schema={proficiencySchema}
      fields={[proficiencyContentField()]}
      defaultValues={defaults}
      onSubmit={vi.fn()}
      footer={(form) => {
        formRef.current = form
        return null
      }}
    />
  )
}

describe('AbilityProficiencyDisclosureField', () => {
  it('add writes true and remove writes false without unregistering', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(
      <ProficiencyHarness
        defaults={{ challengeRating: '5', proficient: false }}
        formRef={formRef}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Include proficiency bonus (+3)' }))
    expect(formRef.current?.getValues('proficient')).toBe(true)
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove proficiency bonus' }))
    expect(formRef.current?.getValues('proficient')).toBe(false)
  })

  it('keeps remove action visible while proficiency is included', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(
      <ProficiencyHarness
        defaults={{ challengeRating: '5', proficient: true }}
        formRef={formRef}
      />,
    )
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
  })

  it('shows add action with signed bonus while proficiency is excluded and CR resolves', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(
      <ProficiencyHarness
        defaults={{ challengeRating: '5', proficient: false }}
        formRef={formRef}
      />,
    )
    const add = screen.getByRole('button', { name: 'Include proficiency bonus (+3)' })
    expect(add).toBeInTheDocument()
    expect(add).toHaveTextContent('Include proficiency bonus (+3)')
  })

  it('shows resolved save DC contribution hint when proficiency is included', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(
      <ProficiencyHarness
        defaults={{ challengeRating: '5', proficient: true }}
        formRef={formRef}
      />,
    )

    const hint = screen.getByText('Adds +3 to DC.')
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
  })

  it('shows unresolved proficiency copy when challenge rating is missing', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<ProficiencyHarness defaults={{ proficient: true }} formRef={formRef} />)

    expect(
      screen.getByText('Adds proficiency bonus once challenge rating is set.'),
    ).toBeInTheDocument()
  })

  it('omits contribution hint while proficiency is excluded', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(
      <ProficiencyHarness
        defaults={{ challengeRating: '5', proficient: false }}
        formRef={formRef}
      />,
    )

    expect(screen.queryByText(/Adds \+/)).not.toBeInTheDocument()
    expect(screen.queryByText(/once challenge rating is set/)).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Include proficiency bonus (+3)' }),
    ).toBeInTheDocument()
  })

  it('shows attack roll contribution hint for attack-bonus role', () => {
    const attackSchema = z.object({
      challengeRating: z.string().optional(),
      proficient: z.boolean().optional(),
    })

    render(
      <Form
        schema={attackSchema}
        fields={[
          {
            kind: 'slot',
            composition: 'content',
            name: 'proficient',
            boundNames: ['proficient'],
            width: 'full',
            render: ({ idPrefix }) => (
              <AbilityProficiencyDisclosureField
                name="proficient"
                idPrefix={idPrefix}
                role="attack-bonus"
                context={{ kind: 'challenge-rating' }}
              />
            ),
          },
        ]}
        defaultValues={{ challengeRating: '5', proficient: true }}
        onSubmit={vi.fn()}
      />,
    )
    expect(screen.getByText('Adds +3 to attack rolls.')).toBeInTheDocument()
  })

  it('renders proficiency hint through abilityCalculationFields slot composition', () => {
    const calculationSchema = z.object({
      calculation: z
        .object({
          reference: z.object({ kind: z.string(), ability: z.string().optional() }).optional(),
          proficient: z.boolean().optional(),
        })
        .optional(),
      challengeRating: z.string().optional(),
    })

    render(
      <Form
        schema={calculationSchema}
        fields={[
          {
            kind: 'group',
            fields: abilityCalculationFields({
              prefix: 'calculation',
              role: 'save-dc',
              layout: 'save-dc',
              context: { kind: 'challenge-rating' },
            }),
          },
        ]}
        defaultValues={{
          calculation: {
            reference: { kind: 'ability', ability: 'intelligence' },
            proficient: true,
          },
          challengeRating: '5',
        }}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByText('Adds +3 to DC.')).toBeInTheDocument()
  })
})
