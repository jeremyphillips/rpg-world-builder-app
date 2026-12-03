import { useEffect } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import { makeContentFormCtx } from '../../../../../lib/fixtures/content-form-ctx'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { monsterFormTestValues } from '../../../../lib/monster-form-test-values'
import {
  buildMonsterInput,
  monsterToFormValues,
  type MonsterFormValues,
} from '../../../../lib/monster-form-values'
import { normalizeMonsterFormValues } from '../../../../lib/normalize-monster-form-values'
import { resolveActionStatBlockRulesFacingForForm } from '../../../../lib/presentation/resolve-action-stat-block-rules-facing-for-form'
import { createMonsterActionFromAcquisition } from '../../../../lib/actions/acquisition/monster-action-acquisition'
import type { MonsterActionDraftRow } from '../../../../lib/actions/draft/monster-action-presets'
import { MonsterActionSections } from '../action-sections'

const ctx = {
  entityCatalogLayer: 'homebrew',
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

const customizedBite: MonsterActionDraftRow = {
  id: 'bite',
  kind: 'natural-weapon',
  name: 'Bite',
  mode: 'melee',
  reach: 15,
  properties: ['finesse'],
  damageType: 'fire',
  damage: { dice: { count: 2, faces: 6 } },
  description: '<p>Venom</p>',
  limitedUse: { kind: 'recharge', minRoll: 5 },
  onHit: {
    effects: [{ kind: 'damage', damageType: 'poison', roll: { dice: { count: 1, faces: 6 } } }],
  },
}

function valuesWith(actions: MonsterActionDraftRow[]): MonsterFormValues {
  return monsterFormTestValues({
    name: 'Scout',
    actions: actions as MonsterFormValues['actions'],
  })
}

function Host({
  values,
  formRef,
  formCtx,
}: {
  values: MonsterFormValues
  formRef?: { current: UseFormReturn<MonsterFormValues> | null }
  formCtx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: values,
  })
  useEffect(() => {
    if (formRef) formRef.current = form
  })
  const resolvedCtx = formCtx ?? ctx
  return (
    <FormProvider {...form}>
      <MonsterActionSections ctx={resolvedCtx} />
    </FormProvider>
  )
}

function biteRow(values: MonsterFormValues): MonsterActionDraftRow | undefined {
  const sections = [values.actions, values.bonusActions, values.reactions]
  for (const rows of sections) {
    const match = rows.find((row) => row.id === 'bite')
    if (match) return match as MonsterActionDraftRow
  }
  return undefined
}

describe('attack default ownership', () => {
  it('keeps created attack damage across selection without storing reach', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'attack' })
    const attack = { ...created, name: 'Slash' }
    const note = { id: 'note', kind: 'custom' as const, name: 'Note' }

    render(<Host values={valuesWith([note, attack])} formRef={formRef} />)

    await waitFor(() => {
      const row = formRef.current!.getValues().actions.find((item) => item.id === attack.id)
      expect(row).toMatchObject({ damage: { dice: { count: 1, faces: 6 } } })
      expect(row).not.toHaveProperty('reach')
    })

    await user.click(screen.getByRole('button', { name: /Slash/i }))
    expect(screen.getByLabelText('Number of dice')).toHaveValue(1)
    await user.click(screen.getByRole('button', { name: /Note/i }))

    const after = formRef.current!.getValues().actions.find((item) => item.id === attack.id)
    expect(after).toMatchObject({ damage: { dice: { count: 1, faces: 6 } } })
    expect(after).not.toHaveProperty('reach')
    expect(formRef.current!.getFieldState('actions.1.damage').isDirty).toBe(false)
    expect(formRef.current!.getFieldState('actions.1.reach').isDirty).toBe(false)
  })

  it('leaves an incomplete saved attack incomplete and restores that baseline on reset', async () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const initial = valuesWith([{ id: 'old', kind: 'attack', name: 'Old', modes: ['melee'] }])

    render(<Host values={initial} formRef={formRef} />)

    await waitFor(() => {
      expect(screen.getByLabelText('Number of dice')).toBeInTheDocument()
    })
    expect(formRef.current!.getValues().actions[0]).toMatchObject({
      damage: { dice: { count: undefined, faces: undefined } },
    })
    expect(
      (formRef.current!.getValues().actions[0] as { reach?: unknown } | undefined)?.reach,
    ).toBeUndefined()
    expect(formRef.current!.formState.isDirty).toBe(false)

    act(() => {
      formRef.current!.setValue('actions.0.damage', { dice: { count: 2, faces: 8 } })
    })
    expect(formRef.current!.getValues('actions.0')).toMatchObject({
      damage: { dice: { count: 2, faces: 8 } },
    })
    act(() => formRef.current!.reset())
    await waitFor(() => {
      expect(formRef.current!.getValues().actions[0]).toMatchObject({
        damage: { dice: { count: undefined, faces: undefined } },
      })
    })
    expect(
      (formRef.current!.getValues().actions[0] as { reach?: unknown } | undefined)?.reach,
    ).toBeUndefined()
  })

  it('duplicates an attack without inventing reach or replacing its roll', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'attack' })
    const attack = { ...created, name: 'Slash', damage: { dice: { count: 2, faces: 8 as const } } }

    render(<Host values={valuesWith([attack])} formRef={formRef} />)

    await user.click(screen.getByRole('button', { name: 'Actions for Slash' }))
    await user.click(screen.getByRole('menuitem', { name: /Duplicate/i }))

    await waitFor(() => {
      expect(formRef.current!.getValues().actions).toHaveLength(2)
    })
    const [source, copy] = formRef.current!.getValues().actions
    expect(copy?.id).not.toBe(source?.id)
    expect(copy).toMatchObject({ damage: { dice: { count: 2, faces: 8 } } })
    expect(copy).not.toHaveProperty('reach')
    expect(source).toMatchObject({ damage: { dice: { count: 2, faces: 8 } } })
  })
})

describe('natural weapon action round trip', () => {
  it('keeps unmounted mechanics through switch, move, save, reload, and edit', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const initial = valuesWith([
      customizedBite,
      {
        id: 'slam',
        kind: 'natural-weapon',
        name: 'Slam',
        mode: 'melee',
        damageType: 'bludgeoning',
      },
    ])

    const view = render(<Host values={initial} formRef={formRef} />)

    await waitFor(() => {
      const row = biteRow(formRef.current!.getValues())
      expect(row?.kind === 'natural-weapon' ? row.reach : undefined).toBe(15)
    })
    expect(biteRow(formRef.current!.getValues())).toMatchObject({
      properties: ['finesse'],
      limitedUse: { kind: 'recharge', minRoll: 5 },
      damageType: 'fire',
      description: '<p>Venom</p>',
      onHit: {
        effects: [{ kind: 'damage', damageType: 'poison', roll: { dice: { count: 1, faces: 6 } } }],
      },
    })
    const onHitHint = screen.getByText(
      'Effects that apply when this attack hits, beyond its primary damage.',
    )
    const details = screen.getByRole('textbox', { name: 'Additional details' })
    expect(
      onHitHint.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Slam/i }))
    await user.click(screen.getByRole('button', { name: /Bite/i }))
    const reopened = biteRow(formRef.current!.getValues())
    expect(reopened?.kind === 'natural-weapon' ? reopened.reach : undefined).toBe(15)
    const row = biteRow(formRef.current!.getValues())
    expect(row?.kind === 'natural-weapon' ? row.properties : undefined).toEqual(['finesse'])
    expect(row).toMatchObject({
      description: '<p>Venom</p>',
      damage: { dice: { count: 2, faces: 6 } },
      onHit: {
        effects: [{ kind: 'damage', damageType: 'poison', roll: { dice: { count: 1, faces: 6 } } }],
      },
    })

    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    const name = screen.getByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Fangs')
    await user.keyboard('{Enter}')
    const counts = screen.getAllByRole('spinbutton', { name: 'Damage roll Number of dice' })
    await user.clear(counts[0]!)
    await user.type(counts[0]!, '3')
    expect(formRef.current!.getFieldState('actions.0.damage.dice.count').isDirty).toBe(true)

    const saved = buildMonsterInput(formRef.current!.getValues(), undefined, 'draft')
    const reloaded = monsterToFormValues({
      ...saved,
      id: 'm1',
      catalogLayer: 'homebrew',
      status: 'draft',
      rulesetId: 'srd',
      slug: 'scout',
    } as never)
    expect(reloaded.actions[0]).toMatchObject({
      id: 'bite',
      name: 'Fangs',
      reach: 15,
      properties: ['finesse'],
      damageType: 'fire',
      damage: { dice: { faces: 6 } },
      limitedUse: { kind: 'recharge', minRoll: 5 },
      description: '<p>Venom</p>',
    })

    view.unmount()
    const reloadedForm: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host values={reloaded} formRef={reloadedForm} />)
    await waitFor(() => {
      const action = reloadedForm.current!.getValues().actions[0] as
        | MonsterActionDraftRow
        | undefined
      expect(action?.kind === 'natural-weapon' ? action.reach : undefined).toBe(15)
    })
    await user.click(screen.getAllByRole('button', { name: /Fangs/i })[0]!)
    await user.click(screen.getAllByRole('button', { name: 'Edit name' })[0]!)
    const reloadedName = screen.getAllByRole('textbox', { name: 'Name' })[0]!
    await user.clear(reloadedName)
    await user.type(reloadedName, 'Fangs again')
    await user.keyboard('{Enter}')
    const again = buildMonsterInput(reloadedForm.current!.getValues(), undefined, 'draft')
    const action = (again.actions as Array<Record<string, unknown>>)[0]
    expect(action).toMatchObject({
      name: 'Fangs again',
      reach: 15,
      properties: ['finesse'],
      limitedUse: { kind: 'recharge', minRoll: 5 },
      damageType: 'fire',
    })
  })

  it('shows Change for a preset damage type and the select until a custom type is chosen', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        formRef={formRef}
        values={valuesWith([
          {
            id: 'claw',
            kind: 'natural-weapon',
            name: 'Claw',
            mode: 'melee',
            reach: 5,
            damageType: 'piercing',
            damage: { dice: { count: 1, faces: 6 } },
          },
          { id: 'custom', kind: 'natural-weapon', name: 'Gore', mode: 'melee', reach: 5 },
        ])}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Claw')
    })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Change Type' })).toBeInTheDocument()
    })
    expect(screen.queryByRole('combobox', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add details' })).toBeInTheDocument()
    expect(screen.getByText('Ability modifiers are applied automatically.')).toBeInTheDocument()
    expect(
      screen.getByText('Effects that apply when this attack hits, beyond its primary damage.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Mode')).not.toBeInTheDocument()
    expect(screen.queryByText('Limit')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Move to')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Gore/i }))
    expect(screen.queryByRole('button', { name: 'Change Type' })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Type' })).toBeInTheDocument()
  })
})

describe('form value lifecycle (reproduce-mounted)', () => {
  const rulesCtx = {
    ...makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' }),
    damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
  } as ContentFormCtx

  it('commits default die size when natural-weapon count is entered without opening die size', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const slam: MonsterActionDraftRow = {
      id: 'slam',
      kind: 'natural-weapon',
      name: 'Slam',
      mode: 'melee',
      reach: 5,
      damageType: 'bludgeoning',
    }

    render(
      <Host
        values={monsterFormTestValues({
          name: 'Scout',
          challengeRating: '1',
          actions: [slam],
        })}
        formRef={formRef}
        formCtx={rulesCtx}
      />,
    )

    const countField = await screen.findByLabelText('Number of dice')
    await user.clear(countField)
    await user.type(countField, '2')

    await waitFor(() => {
      expect(formRef.current?.getValues('actions.0.damage')).toEqual({
        dice: { count: 2, faces: 6 },
      })
    })

    const values = formRef.current!.getValues()
    const preview = resolveActionStatBlockRulesFacingForForm({
      values,
      ctx: rulesCtx,
      actionId: 'slam',
      section: 'actions',
    })
    expect(preview.status).toBe('ready')

    const prepared = normalizeMonsterFormValues(values, {
      intent: 'publish',
      mode: 'create',
    })
    const action = (prepared.actions as Record<string, unknown>[])[0]
    expect(action?.damage).toEqual({ dice: { count: 2, faces: 6 } })
  })

  it('keeps loaded count-only damage partial until the author edits count', () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const slam: MonsterActionDraftRow = {
      id: 'slam',
      kind: 'natural-weapon',
      name: 'Slam',
      mode: 'melee',
      reach: 5,
      damageType: 'bludgeoning',
      damage: { dice: { count: 2 } },
    }

    render(
      <Host
        values={monsterFormTestValues({
          name: 'Scout',
          challengeRating: '1',
          actions: [slam],
        })}
        formRef={formRef}
        formCtx={rulesCtx}
      />,
    )

    const preview = resolveActionStatBlockRulesFacingForForm({
      values: formRef.current!.getValues(),
      ctx: rulesCtx,
      actionId: 'slam',
      section: 'actions',
    })
    expect(preview.status).toBe('incomplete')
  })

  it('keeps attack preview incomplete when dice are complete but the flat modifier pair is unfinished', async () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const claw: MonsterActionDraftRow = {
      id: 'claw',
      kind: 'natural-weapon',
      name: 'Claw',
      mode: 'melee',
      reach: 5,
      damageType: 'slashing',
      damage: { dice: { count: 2, faces: 6 } },
    }

    render(
      <Host
        values={monsterFormTestValues({
          name: 'Bear',
          challengeRating: '2',
          actions: [claw],
        })}
        formRef={formRef}
        formCtx={rulesCtx}
      />,
    )

    await waitFor(() => expect(screen.getByLabelText('Number of dice')).toBeInTheDocument())
    act(() => {
      formRef.current!.setValue('actions.0.damage', {
        dice: { count: 2, faces: 6 },
        flatOperator: '+',
      })
    })

    await waitFor(() => {
      expect(formRef.current?.getValues('actions.0.damage')).toMatchObject({
        dice: { count: 2, faces: 6 },
        flatOperator: '+',
      })
      expect(formRef.current?.getValues('actions.0.damage.flatAmount')).toBeUndefined()
    })

    const values = formRef.current!.getValues()
    const preview = resolveActionStatBlockRulesFacingForForm({
      values,
      ctx: rulesCtx,
      actionId: 'claw',
      section: 'actions',
    })
    expect(preview.status).toBe('incomplete')

    const previewPanel = screen.queryByText('Preview')?.closest('.ui-panel')
    if (previewPanel) {
      expect(previewPanel.textContent ?? '').not.toMatch(/\+\s*undefined/)
      expect(previewPanel.textContent ?? '').not.toContain('NaN')
    }

    const prepared = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
    expect((prepared.actions as Record<string, unknown>[])[0]?.damage).toEqual({
      dice: { count: 2, faces: 6 },
      flatOperator: '+',
    })
  })

  it('keeps a partial on-hit damage roll when only dice count is authored', async () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        formRef={formRef}
        formCtx={rulesCtx}
        values={monsterFormTestValues({
          name: 'Scorpion',
          challengeRating: '1',
          actions: [
            {
              id: 'sting',
              kind: 'natural-weapon',
              name: 'Sting',
              mode: 'melee',
              reach: 10,
              damageType: 'piercing',
              damage: { dice: { count: 1, faces: 6 } },
              onHit: {
                effects: [{ kind: 'damage', damageType: 'poison', roll: { dice: { count: 2 } } }],
              },
            },
          ],
        })}
      />,
    )

    await waitFor(() => {
      const effect = formRef.current?.getValues('actions.0.onHit.effects.0')
      expect(effect).toMatchObject({
        kind: 'damage',
        roll: { dice: { count: 2 } },
      })
      if (effect?.kind === 'damage') {
        expect(effect.roll?.dice?.faces).toBeUndefined()
      }
    })

    const values = formRef.current!.getValues()
    const prepared = normalizeMonsterFormValues(values, {
      intent: 'publish',
      mode: 'create',
    })
    const effect = (
      (prepared.actions as Record<string, unknown>[])[0]?.onHit as {
        effects?: Record<string, unknown>[]
      }
    )?.effects?.[0]
    expect(effect).toMatchObject({
      kind: 'damage',
      damageType: 'poison',
      roll: { dice: { count: 2 } },
    })
    expect(() => buildMonsterInput(values, undefined, 'publish')).toThrow()
  })
})
