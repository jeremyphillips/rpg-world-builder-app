import { FormItems } from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { abilityCalculationFields } from './ability-calculation-fields'
import { AbilityProficiencyDisclosureField } from './ability-proficiency-disclosure-field'

type HostValues = {
  challengeRating?: string
  abilityScores?: Record<string, number>
  proficient?: boolean
}

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
  }
})

function Host({
  defaults,
  formRef,
}: {
  defaults: HostValues
  formRef: { current: UseFormReturn<HostValues> | null }
}) {
  const form = useForm<HostValues>({ defaultValues: defaults })
  formRef.current = form
  return (
    <FormProvider {...form}>
      <AbilityProficiencyDisclosureField
        name="proficient"
        role="save-dc"
        context={{ kind: 'challenge-rating' }}
      />
    </FormProvider>
  )
}

describe('AbilityProficiencyDisclosureField', () => {
  it('add writes true and remove writes false without unregistering', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ challengeRating: '5', proficient: false }} formRef={formRef} />)

    await user.click(screen.getByRole('button', { name: 'Include proficiency bonus' }))
    expect(formRef.current?.getValues('proficient')).toBe(true)
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove proficiency bonus' }))
    expect(formRef.current?.getValues('proficient')).toBe(false)
  })

  it('keeps remove action visible while proficiency is included', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ challengeRating: '5', proficient: true }} formRef={formRef} />)
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
  })

  it('shows add action while proficiency is excluded', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ challengeRating: '5', proficient: false }} formRef={formRef} />)
    expect(screen.getByRole('button', { name: 'Include proficiency bonus' })).toBeInTheDocument()
  })

  it('shows resolved save DC contribution hint when proficiency is included', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ challengeRating: '5', proficient: true }} formRef={formRef} />)

    const hint = screen.getByText('Adds +3 to DC.')
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
  })

  it('shows unresolved proficiency copy when challenge rating is missing', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ proficient: true }} formRef={formRef} />)

    expect(
      screen.getByText('Adds proficiency bonus once challenge rating is set.'),
    ).toBeInTheDocument()
  })

  it('omits contribution hint while proficiency is excluded', () => {
    const formRef: { current: UseFormReturn<HostValues> | null } = { current: null }
    render(<Host defaults={{ challengeRating: '5', proficient: false }} formRef={formRef} />)

    expect(screen.queryByText(/Adds \+/)).not.toBeInTheDocument()
    expect(screen.queryByText(/once challenge rating is set/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Include proficiency bonus' })).toBeInTheDocument()
  })

  it('shows attack roll contribution hint for attack-bonus role', () => {
    function AttackHost() {
      const form = useForm({ defaultValues: { challengeRating: '5', proficient: true } })
      return (
        <FormProvider {...form}>
          <AbilityProficiencyDisclosureField
            name="proficient"
            role="attack-bonus"
            context={{ kind: 'challenge-rating' }}
          />
        </FormProvider>
      )
    }
    render(<AttackHost />)
    expect(screen.getByText('Adds +3 to attack rolls.')).toBeInTheDocument()
  })

  it('renders proficiency hint through abilityCalculationFields slot composition', () => {
    function CalculationHost() {
      const form = useForm({
        defaultValues: {
          calculation: {
            reference: { kind: 'ability', ability: 'intelligence' },
            proficient: true,
          },
          challengeRating: '5',
        },
      })
      return (
        <FormProvider {...form}>
          <FormItems
            idPrefix="probe"
            items={abilityCalculationFields({
              prefix: 'calculation',
              role: 'save-dc',
              layout: 'save-dc',
              context: { kind: 'challenge-rating' },
            })}
          />
        </FormProvider>
      )
    }

    render(<CalculationHost />)
    expect(screen.getByText('Adds +3 to DC.')).toBeInTheDocument()
  })
})
