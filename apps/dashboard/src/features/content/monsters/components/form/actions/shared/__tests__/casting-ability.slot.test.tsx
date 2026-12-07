import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Field, FieldLayout } from '@rpg/ui'
import { Form, type FormItem } from '@rpg/ui/form'
import type { UseFormReturn } from 'react-hook-form'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import {
  SPELLCASTING_ABILITY_FIELD_LABEL,
  SPELLCASTING_ABILITY_PRIMARY_HINT,
  SPELLCASTING_ABILITY_SHARED_HINT,
} from '../../../../../../lib/forms/mechanics/save-authoring/ability-reference/spellcasting-ability-field-copy'
import {
  MONSTER_LEGENDARY_SPELLCASTING_FIELD_HINT,
  MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL,
} from '../../../../../lib/actions/spell/monster-spell-form-labels'
import { resolveMonsterCreateDefaultValues } from '../../../../../lib/form/monster-form-values'
import {
  MonsterActionCastingAbilityField,
  MonsterLegendarySpellcastingActionField,
} from '../casting-ability.slot'

const SPELLCASTING_ABILITY_LABEL = SPELLCASTING_ABILITY_FIELD_LABEL

const schema = z.object({
  challengeRating: z.string().optional(),
  actions: z.array(z.record(z.string(), z.unknown())).optional(),
  bonusActions: z.array(z.record(z.string(), z.unknown())).optional(),
  legendaryActions: z
    .object({
      actions: z.array(z.record(z.string(), z.unknown())).optional(),
    })
    .optional(),
})

type FixtureValues = z.infer<typeof schema>

function ControlShell({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  const fieldId = 'casting-ability-control-shell'
  return (
    <Field.Root
      id={fieldId}
      size="md"
      controlSize="md"
      required
      hint={hint}
      hintPosition="below-label"
      anatomy
    >
      <FieldLayout
        wrapControl={false}
        label={<Field.Label>{label}</Field.Label>}
        control={children}
      />
    </Field.Root>
  )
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

function renderCastingAbilityControl(
  defaultValues: FixtureValues,
  options: {
    fieldPath: string
    profile?: 'primary' | 'shared'
    currentActionId?: string
    sourceActionId?: string
    onBlocked?: (message: string) => void
    footer?: (form: UseFormReturn<FixtureValues>) => React.ReactNode
  },
) {
  const hint =
    options.profile === 'primary'
      ? SPELLCASTING_ABILITY_PRIMARY_HINT
      : SPELLCASTING_ABILITY_SHARED_HINT
  const fields: FormItem[] = [
    {
      kind: 'slot',
      composition: 'control',
      name: 'castingAbility',
      boundNames: ['castingAbility'],
      required: true,
      heading: {
        label: SPELLCASTING_ABILITY_FIELD_LABEL,
        hint: { text: hint, position: 'below-label' },
      },
      render: () => (
        <MonsterActionCastingAbilityField
          name={options.fieldPath}
          currentActionId={options.currentActionId}
          sourceActionId={options.sourceActionId}
          onBlocked={options.onBlocked}
          preview="save-dc"
        />
      ),
    },
  ]

  render(
    <Form
      schema={schema}
      fields={fields}
      defaultValues={defaultValues}
      onSubmit={vi.fn()}
      footer={options.footer}
    />,
  )
}

describe('MonsterActionCastingAbilityField', () => {
  it('renders a schema-styled select for spellcasting ability', () => {
    renderCastingAbilityControl(resolveMonsterCreateDefaultValues(), {
      fieldPath: 'actions.0.castingAbility',
    })
    expect(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL })).toBeInTheDocument()
    expect(
      screen.getByText('Choose an ability or reuse one from an existing action.'),
    ).toBeInTheDocument()
  })

  it('uses the primary hint on the Spellcasting action that defines the ability', () => {
    renderCastingAbilityControl(resolveMonsterCreateDefaultValues(), {
      fieldPath: 'actions.0.castingAbility',
      profile: 'primary',
      currentActionId: 'actions-0',
    })
    expect(
      screen.getByText(
        'Choose the ability used to cast these spells. Other actions can reuse this ability.',
      ),
    ).toBeInTheDocument()
  })

  it('changes a direct ability and refuses a share while a dependent uses the source', async () => {
    const user = userEvent.setup()
    const onBlocked = vi.fn()
    const defaults = resolveMonsterCreateDefaultValues()
    defaults.challengeRating = '5'
    defaults.actions = [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [],
      },
      {
        id: 'hellfire',
        kind: 'spell',
        name: 'Hellfire Spellcasting',
        castingAbility: { kind: 'ability', ability: 'cha' },
        spells: [],
      },
    ]
    const dependentBonusAction = {
      id: 'step',
      kind: 'spell' as const,
      name: 'Misty Step',
      castingAbility: { kind: 'shared' as const, entryId: 'spellcasting' },
      spells: [],
    }

    function Guarded() {
      const form = useForm({ defaultValues: defaults })
      return (
        <FormProvider {...form}>
          <button
            type="button"
            onClick={() =>
              form.setValue('bonusActions', [dependentBonusAction], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            Attach dependent action
          </button>
          <ControlShell
            label={SPELLCASTING_ABILITY_FIELD_LABEL}
            hint={SPELLCASTING_ABILITY_SHARED_HINT}
          >
            <MonsterActionCastingAbilityField
              name="actions.0.castingAbility"
              currentActionId="spellcasting"
              sourceActionId="spellcasting"
              onBlocked={onBlocked}
              preview="save-dc"
            />
          </ControlShell>
        </FormProvider>
      )
    }

    render(<Guarded />)

    await user.click(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL }))
    const listbox = screen.getByRole('listbox')
    const groupLabels = within(listbox).getAllByText(
      /^Common abilities$|^Other abilities$|^Use another action's ability$/,
    )
    expect(groupLabels[0]).toHaveTextContent("Use another action's ability")
    expect(groupLabels[1]).toHaveTextContent('Common abilities')
    expect(groupLabels[2]).toHaveTextContent('Other abilities')
    await user.click(await screen.findByRole('option', { name: 'Wisdom DC 11' }))
    expect(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL })).toHaveTextContent(
      'Wisdom',
    )
    expect(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL })).toHaveTextContent(
      'DC 11',
    )
    await user.click(screen.getByRole('button', { name: 'Attach dependent action' }))
    onBlocked.mockClear()
    await user.click(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL }))
    await user.click(
      await screen.findByRole('option', {
        name: 'Hellfire Spellcasting (Charisma) DC 11',
      }),
    )
    expect(onBlocked).toHaveBeenCalled()
    expect(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL })).toHaveTextContent(
      'Wisdom',
    )
  })

  it('stores a shared action and shows its spell count and ability', async () => {
    const user = userEvent.setup()
    const defaults = resolveMonsterCreateDefaultValues()
    defaults.actions = [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [{ spellId: 'srd:fireball' }, { spellId: 'srd:mage-hand' }],
      },
    ]
    defaults.legendaryActions = {
      actions: [
        {
          id: 'presence',
          kind: 'spell',
          spellInvocation: 'use-entry',
          spells: [{ spellId: undefined }],
        },
      ],
    }

    function Selected() {
      const value = useWatch({ name: 'legendaryActions.actions.0.castingAbility' })
      return <output data-testid="casting-ability">{JSON.stringify(value ?? null)}</output>
    }

    const fields: FormItem[] = [
      {
        kind: 'slot',
        composition: 'control',
        name: 'castingAbility',
        boundNames: ['castingAbility'],
        required: true,
        heading: {
          label: MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL,
          hint: { text: MONSTER_LEGENDARY_SPELLCASTING_FIELD_HINT, position: 'below-label' },
        },
        render: () => (
          <MonsterLegendarySpellcastingActionField name="legendaryActions.actions.0.castingAbility" />
        ),
      },
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={defaults}
        onSubmit={vi.fn()}
        footer={() => <Selected />}
      />,
    )

    await user.click(
      screen.getByRole('combobox', { name: MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL }),
    )
    await user.click(
      await screen.findByRole('option', { name: 'Spellcasting · 2 spells · Intelligence' }),
    )
    expect(screen.getByTestId('casting-ability')).toHaveTextContent(
      JSON.stringify({ kind: 'shared', entryId: 'spellcasting' }),
    )
  })
})
