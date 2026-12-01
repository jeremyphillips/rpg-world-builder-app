import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { AbilityReferenceSelectField } from './ability-reference-select-field'

type FixtureValues = {
  scores: Record<string, number | undefined>
  proficiencyBonus?: number
  source: {
    reference?: { kind: string; ability?: string }
    proficient?: boolean
  }
}

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

function Host({
  defaultValues,
  onChangeScores,
}: {
  defaultValues: FixtureValues
  onChangeScores?: (next: Record<string, number | undefined>) => void
}) {
  const form = useForm<FixtureValues>({ defaultValues })
  return (
    <FormProvider {...form}>
      {onChangeScores ? (
        <button
          type="button"
          onClick={() => {
            const next = { ...form.getValues('scores'), con: 10 }
            form.setValue('scores', next)
            onChangeScores(next)
          }}
        >
          Lower Constitution
        </button>
      ) : null}
      <AbilityReferenceSelectField
        name="source.reference"
        proficientName="source.proficient"
        role="save-dc"
        layout="save-dc"
        context={{
          kind: 'direct',
          abilityScoresPath: 'scores',
          proficiencyBonusPath: 'proficiencyBonus',
        }}
        label="DC ability"
      />
    </FormProvider>
  )
}

describe('AbilityReferenceSelectField', () => {
  it('resolves save DC previews from direct context facts', async () => {
    const user = userEvent.setup()
    render(
      <Host
        defaultValues={{
          scores: { con: 14, str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
          proficiencyBonus: 3,
          source: { proficient: true },
        }}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
    expect(await screen.findByRole('option', { name: /Constitution.*DC 13/ })).toBeInTheDocument()
    await user.click(await screen.findByRole('option', { name: /Constitution.*DC 13/ }))
    expect(screen.getByRole('combobox', { name: 'DC ability' })).toHaveTextContent('Constitution')
  })
})
