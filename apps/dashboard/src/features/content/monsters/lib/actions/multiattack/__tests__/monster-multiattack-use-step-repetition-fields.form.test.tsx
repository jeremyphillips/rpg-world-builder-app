import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { FormItems } from '@rpg/ui/form'

import { MONSTER_MULTIATTACK_ADD_REPETITION_LABEL } from '../monster-multiattack-form-labels'
import type { MonsterActionDraftRow } from '../../draft/monster-action-presets'
import { monsterMultiattackUseStepRepetitionGroupItems } from '../monster-multiattack-use-step-repetition-fields'

const fireBreath = {
  id: 'fire-breath',
  kind: 'save',
  name: 'Fire Breath',
} as MonsterActionDraftRow

const spellcasting = {
  id: 'spellcasting',
  kind: 'spell',
  name: 'Spellcasting',
  spells: [{ spellId: 'srd:counterspell' }],
} as MonsterActionDraftRow

function Harness({
  step,
  actionRows,
}: {
  step: Record<string, unknown>
  actionRows: MonsterActionDraftRow[]
}) {
  const multiattack = {
    id: 'multiattack',
    kind: 'multiattack' as const,
    name: 'Multiattack',
    steps: [{ count: 1, actionIds: ['bite'] }, step],
  }
  const form = useForm({
    defaultValues: {
      actions: [multiattack, ...actionRows] as MonsterActionDraftRow[],
    },
  })
  return (
    <FormProvider {...form}>
      <FormItems
        idPrefix="multiattack-use-step-repetition"
        namePrefix="actions.0.steps.1"
        items={[
          {
            kind: 'slot',
            composition: 'group',
            name: 'multiattackUseStepRepetition',
            items: monsterMultiattackUseStepRepetitionGroupItems({
              section: 'actions',
              fallbackActionRows: actionRows,
            }),
          },
        ]}
      />
    </FormProvider>
  )
}

describe('monsterMultiattackUseStepRepetitionGroupItems', () => {
  it('hides Add repetition for spellcasting', () => {
    render(
      <Harness
        step={{ kind: 'use', mode: 'single', actionId: 'spellcasting' }}
        actionRows={[spellcasting, fireBreath]}
      />,
    )
    expect(
      screen.queryByRole('button', { name: MONSTER_MULTIATTACK_ADD_REPETITION_LABEL }),
    ).not.toBeInTheDocument()
  })

  it('keeps Add repetition for non-spell actions', () => {
    render(
      <Harness
        step={{ kind: 'use', mode: 'single', actionId: 'fire-breath' }}
        actionRows={[spellcasting, fireBreath]}
      />,
    )
    expect(
      screen.getByRole('button', { name: MONSTER_MULTIATTACK_ADD_REPETITION_LABEL }),
    ).toBeInTheDocument()
  })

  it('shows Times for invalid stored spell repetition', () => {
    render(
      <Harness
        step={{ kind: 'use', mode: 'single', actionId: 'spellcasting', count: 2 }}
        actionRows={[spellcasting, fireBreath]}
      />,
    )
    expect(
      screen.queryByRole('button', { name: MONSTER_MULTIATTACK_ADD_REPETITION_LABEL }),
    ).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove repetition' })).toBeInTheDocument()
  })
})
