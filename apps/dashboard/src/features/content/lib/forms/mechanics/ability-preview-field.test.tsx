import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { AbilitySourcePreviewAbilityField } from './ability-preview-field'

type FixtureValues = {
  scores: Record<string, number | undefined>
  proficiencyBonus?: number
  source: {
    ability?: string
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
      <AbilitySourcePreviewAbilityField
        name="source.ability"
        proficientName="source.proficient"
        role="save-dc"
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

describe('AbilitySourcePreviewAbilityField', () => {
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
    expect(screen.getByRole('combobox', { name: 'DC ability' })).toHaveTextContent(/DC 13/)
  })

  it('shows a zero modifier when the score is 10 and proficiency is excluded', async () => {
    const user = userEvent.setup()
    render(
      <Host
        defaultValues={{
          scores: { con: 10, str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
          source: { proficient: false },
        }}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
    expect(await screen.findByRole('option', { name: /Constitution.*DC 8/ })).toBeInTheDocument()
  })

  it('omits trailing when proficiency applies but the bonus path is empty', async () => {
    const user = userEvent.setup()
    render(
      <Host
        defaultValues={{
          scores: { con: 14, str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
          source: { proficient: true },
        }}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
    const constitution = await screen.findByRole('option', { name: /^Constitution$/ })
    expect(constitution).toBeInTheDocument()
    expect(constitution).not.toHaveTextContent('DC')
  })

  it('omits trailing when the score is empty', async () => {
    const user = userEvent.setup()
    render(
      <Host
        defaultValues={{
          scores: { str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
          proficiencyBonus: 2,
          source: { proficient: true },
        }}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
    const constitution = await screen.findByRole('option', { name: /^Constitution$/ })
    expect(constitution).not.toHaveTextContent('DC')
  })

  it('updates the trigger when scores change', async () => {
    const user = userEvent.setup()
    render(
      <Host
        defaultValues={{
          scores: { con: 14, str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
          proficiencyBonus: 3,
          source: { ability: 'con', proficient: true },
        }}
        onChangeScores={() => undefined}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'DC ability' })).toHaveTextContent(/DC 13/)
    await user.click(screen.getByRole('button', { name: 'Lower Constitution' }))
    expect(screen.getByRole('combobox', { name: 'DC ability' })).toHaveTextContent(/DC 11/)
  })
})
