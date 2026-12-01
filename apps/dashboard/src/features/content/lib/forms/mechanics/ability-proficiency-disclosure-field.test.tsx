import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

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
})
