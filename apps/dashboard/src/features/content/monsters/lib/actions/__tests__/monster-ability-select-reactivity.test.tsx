import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { AbilityReferenceSelectField } from '../../../../lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-field'
import { monsterFormTestValues } from '../../form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../form/monster-form-values'
import { SPELLCASTING_ABILITY_FIELD_LABEL } from '../../../../lib/forms/mechanics/save-authoring/ability-reference/spellcasting-ability-field-copy'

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

describe('monster ability select reactivity', () => {
  it('updates an attack bonus in a reaction from root scores and proficiency', async () => {
    const user = userEvent.setup()
    const defaultValues = monsterFormTestValues({
      name: 'Reaction ability test',
      challengeRating: '5',
      abilityScores: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      reactions: [
        {
          id: 'slash',
          kind: 'attack',
          name: 'Slash',
          bonusSource: {
            reference: { kind: 'ability', ability: 'str' },
            proficient: true,
          },
        },
      ] as unknown as MonsterFormValues['reactions'],
    })

    function Host() {
      const form = useForm<MonsterFormValues>({ defaultValues })
      return (
        <FormProvider {...form}>
          <button type="button" onClick={() => form.setValue('abilityScores.str', 10)}>
            Lower strength
          </button>
          <AbilityReferenceSelectField
            name="reactions.0.bonusSource.reference"
            proficientName="reactions.0.bonusSource.proficient"
            role="attack-bonus"
            layout="attack-bonus"
            context={{ kind: 'challenge-rating' }}
          />
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('combobox', { name: 'Ability' }))
    expect(await screen.findByRole('option', { name: 'Strength +8 to hit' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Lower strength' }))
    await user.click(screen.getByRole('combobox', { name: 'Ability' }))
    expect(await screen.findByRole('option', { name: 'Strength +3 to hit' })).toBeInTheDocument()
  })

  it('omits trailing until proficiency is a boolean', async () => {
    const user = userEvent.setup()
    const defaultValues = monsterFormTestValues({
      name: 'Reaction proficiency preview',
      challengeRating: '5',
      abilityScores: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      reactions: [
        {
          id: 'slash',
          kind: 'attack',
          name: 'Slash',
          bonusSource: { reference: { kind: 'ability', ability: 'str' } },
        },
      ] as unknown as MonsterFormValues['reactions'],
    })

    function Host() {
      const form = useForm<MonsterFormValues>({ defaultValues })
      return (
        <FormProvider {...form}>
          <AbilityReferenceSelectField
            name="reactions.0.bonusSource.reference"
            proficientName="reactions.0.bonusSource.proficient"
            role="attack-bonus"
            layout="attack-bonus"
            context={{ kind: 'challenge-rating' }}
          />
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('combobox', { name: 'Ability' }))
    const strength = await screen.findByRole('option', { name: /^Strength$/ })
    expect(strength).not.toHaveTextContent('to hit')
  })

  it('does not write proficiency from the attack ability select', () => {
    const defaultValues = monsterFormTestValues({
      name: 'Reaction proficiency mount',
      reactions: [
        {
          id: 'slash',
          kind: 'attack',
          name: 'Slash',
          bonusSource: { reference: { kind: 'ability', ability: 'str' } },
        },
      ] as unknown as MonsterFormValues['reactions'],
    })
    const setValueSpy = vi.fn()

    function Host() {
      const form = useForm<MonsterFormValues>({ defaultValues })
      const originalSetValue = form.setValue.bind(form)
      form.setValue = ((name, value, options) => {
        setValueSpy(name, value, options)
        return originalSetValue(name, value, options)
      }) as typeof form.setValue
      return (
        <FormProvider {...form}>
          <AbilityReferenceSelectField
            name="reactions.0.bonusSource.reference"
            proficientName="reactions.0.bonusSource.proficient"
            role="attack-bonus"
            layout="attack-bonus"
            context={{ kind: 'challenge-rating' }}
          />
        </FormProvider>
      )
    }

    render(<Host />)
    expect(
      setValueSpy.mock.calls.some(([name]) => name === 'reactions.0.bonusSource.proficient'),
    ).toBe(false)
  })

  it('updates spell-row trailing when the referenced profile ability changes', async () => {
    const user = userEvent.setup()
    const defaultValues = monsterFormTestValues({
      name: 'Trait save dc source',
      challengeRating: '5',
      abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 },
      actions: [
        {
          id: 'spellcasting',
          kind: 'spell',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [],
        },
      ] as MonsterFormValues['actions'],
    })

    function Host() {
      const form = useForm<MonsterFormValues>({ defaultValues })
      return (
        <FormProvider {...form}>
          <button
            type="button"
            onClick={() =>
              form.setValue('actions.0.castingAbility', { kind: 'ability', ability: 'wis' })
            }
          >
            Switch source
          </button>
          <AbilityReferenceSelectField
            name="traits.0.savingThrow.method.dcSource.reference"
            role="spell-save-dc"
            layout="spellcasting"
            context={{ kind: 'challenge-rating' }}
            label={SPELLCASTING_ABILITY_FIELD_LABEL}
          />
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_FIELD_LABEL }))
    expect(await screen.findByRole('option', { name: /Spellcasting.*DC 14/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Switch source' }))
    await user.click(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_FIELD_LABEL }))
    expect(await screen.findByRole('option', { name: /Spellcasting.*DC 12/ })).toBeInTheDocument()
  })

  it('keeps the same row preview after reordering reaction indices', async () => {
    const user = userEvent.setup()
    const rowA = {
      id: 'slash',
      kind: 'attack',
      name: 'Slash',
      bonusSource: { reference: { kind: 'ability', ability: 'str' }, proficient: true },
    }
    const rowB = {
      id: 'parry',
      kind: 'attack',
      name: 'Parry',
      bonusSource: { reference: { kind: 'ability', ability: 'dex' }, proficient: false },
    }
    const defaultValues = monsterFormTestValues({
      name: 'Reaction reorder test',
      challengeRating: '5',
      abilityScores: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      reactions: [rowA, rowB] as unknown as MonsterFormValues['reactions'],
    })

    function Host() {
      const form = useForm<MonsterFormValues>({ defaultValues })
      const [index, setIndex] = useState(0)
      return (
        <FormProvider {...form}>
          <button
            type="button"
            onClick={() => {
              const [first, second] = form.getValues('reactions')
              form.setValue('reactions', [second!, first!])
              setIndex(1)
            }}
          >
            Reorder reactions
          </button>
          <AbilityReferenceSelectField
            key={index}
            name={`reactions.${index}.bonusSource.reference`}
            proficientName={`reactions.${index}.bonusSource.proficient`}
            role="attack-bonus"
            layout="attack-bonus"
            context={{ kind: 'challenge-rating' }}
          />
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('combobox', { name: 'Ability' }))
    expect(await screen.findByRole('option', { name: 'Strength +8 to hit' })).toBeInTheDocument()
  })
})
