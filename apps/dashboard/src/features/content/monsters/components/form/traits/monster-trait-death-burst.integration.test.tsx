/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import { FormProvider, useFieldArray, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import {
  EFFECT_ADD_LABEL,
  EFFECT_DAMAGE_LABEL,
} from '../../../../lib/effects/effect-authoring-copy'
import { readMonsterSaveOutcomes } from '../../../lib/actions/save/monster-action-save-outcomes'
import { hydrateMonsterTraitFormRow } from '../../../lib/traits/monster-trait-form-hydration'
import { makeContentFormCtx } from '../../../../lib/fixtures/content-form-ctx'
import { monsterFormTestValues } from '../../../lib/monster-form-test-values'
import {
  buildMonsterInput,
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../lib/monster-form-values'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../../../lib/presentation/resolve-trait-stat-block-rules-facing'
import { normalizeMonsterFormValues } from '../../../lib/normalize-monster-form-values'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { MonsterTraitsEditor } from './traits-editor'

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

const traitFacingHost = {
  name: 'Magmin',
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
}

function Host({
  values,
  formRef,
  traitsMoveRef,
  formCtx,
}: {
  values?: MonsterFormValues
  formRef?: { current: UseFormReturn<MonsterFormValues> | null }
  traitsMoveRef?: { current: ((from: number, to: number) => void) | null }
  formCtx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: values ?? { ...resolveMonsterCreateDefaultValues(), name: 'Magmin' },
  })
  const { move: moveTrait } = useFieldArray({ control: form.control, name: 'traits' })
  useEffect(() => {
    if (formRef) formRef.current = form
  }, [form, formRef])
  useEffect(() => {
    if (traitsMoveRef) traitsMoveRef.current = moveTrait
  }, [moveTrait, traitsMoveRef])
  const ctx: ContentFormCtx =
    formCtx ??
    ({
      entityCatalogLayer: 'homebrew',
      damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
    } as ContentFormCtx)
  return (
    <FormProvider {...form}>
      <MonsterTraitsEditor ctx={ctx} />
    </FormProvider>
  )
}

function previewPanel() {
  return screen.getByText('Preview').closest('.ui-panel')
}

function expectLeadPreview() {
  const preview = previewPanel()
  expect(preview).toHaveTextContent(/explodes when it dies/i)
}

async function acquireDeathBurst(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add' }))
  await user.click(screen.getByRole('menuitem', { name: /Death Burst/ }))
}

async function acquireFlyby(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add' }))
  await user.click(screen.getByRole('menuitem', { name: /Flyby/ }))
}

async function selectDeathBurstRow(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole('button', { name: /Death Burst/ })[0]!)
}

function deathBurstTraitIndex(form: UseFormReturn<MonsterFormValues>): number {
  const traits = form.getValues('traits') ?? []
  return traits.findIndex(
    (trait) =>
      trait &&
      typeof trait === 'object' &&
      'preset' in trait &&
      (trait as { preset?: string }).preset === 'death-burst',
  )
}

async function addFailedSaveDamage(user: ReturnType<typeof userEvent.setup>) {
  const failedGroup = screen.getByRole('group', {
    name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
  })
  await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
  await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))
}

describe('death burst trait save disclosure', () => {
  it('opens the saving throw group on acquisition and omits save after remove', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    expect(screen.queryByRole('button', { name: 'Add saving throw' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove saving throw' })).toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      preset: 'death-burst',
      save: {
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
      },
    })
    expectLeadPreview()

    await user.click(screen.getByRole('button', { name: 'Remove saving throw' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.save')).toBeUndefined()
    })
    expect(screen.getByRole('button', { name: 'Add saving throw' })).toBeInTheDocument()
    expectLeadPreview()

    const normalized = normalizeMonsterFormValues(formRef.current!.getValues(), {
      intent: 'publish',
      mode: 'create',
    })
    const traits = normalized.traits as Record<string, unknown>[] | undefined
    expect(traits?.[0]).toMatchObject({ id: expect.any(String), preset: 'death-burst' })
    expect(traits?.[0]).not.toHaveProperty('save')

    const roundTrip = monsterFormTestValues({
      name: 'Magmin',
      traits: traits as MonsterFormValues['traits'],
    })
    expect(roundTrip.traits?.[0]).not.toHaveProperty('save')

    await user.click(screen.getByRole('button', { name: 'Add saving throw' }))
    await waitFor(() => {
      expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    })
    expect(formRef.current?.getValues('traits.0.save')).toMatchObject({
      effects: [],
      outcomes: [
        { result: 'failed-save', effects: [] },
        { result: 'successful-save', effects: [] },
      ],
    })
    expectLeadPreview()
  })

  it('previews only the lead sentence for an incomplete save and blocks publish', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: formRef.current!.getValues('traits.0'),
      monster: traitFacingHost,
    })
    expect(facing?.proseText).toBe('The magmin explodes when it dies.')
    expect(facing?.proseText).not.toMatch(/Saving Throw/i)
    expectLeadPreview()

    expect(() => buildMonsterInput(formRef.current!.getValues(), undefined, 'publish')).toThrow()
  })

  it('does not rehydrate save after reload when save was removed before publish', () => {
    const published = {
      id: 'burst',
      preset: 'death-burst' as const,
    }
    const hydrated = hydrateMonsterTraitFormRow(published)
    expect(hydrated).toMatchObject(published)
    expect(hydrated).not.toHaveProperty('save')
  })

  it('atomically links failed-save damage on the trait row without root save writes', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
    await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const library = formRef.current?.getValues('traits.0.save.effects') as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')

      const outcomes = readMonsterSaveOutcomes(formRef.current!.getValues('traits.0.save.outcomes'))
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expect(within(failedGroup).getByRole('combobox', { name: 'Type' })).toBeInTheDocument()
    expect(
      within(failedGroup).getByRole('spinbutton', { name: /number of dice/i }),
    ).toBeInTheDocument()
    expectLeadPreview()
  })

  it('previews a Magmin-style death burst save clause when the save is complete', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Magmin'
    values.traits = [
      {
        id: 'burst',
        preset: 'death-burst',
        save: {
          saveAbility: 'dex',
          dc: 11,
          emanationFeet: 10,
          effects: [
            {
              id: 'fire',
              kind: 'damage',
              roll: { dice: { count: 2, faces: 6 } },
              damageType: 'fire',
            },
          ],
          outcomes: [
            {
              result: 'failed-save',
              effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
            },
            {
              result: 'successful-save',
              effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
            },
          ],
        },
      },
    ]

    render(<Host values={values} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Death Burst')
    expect(preview).toHaveTextContent(/Dexterity Saving Throw/i)
    expect(preview).toHaveTextContent(/DC 11/i)
    expect(preview).toHaveTextContent(/Fire damage/i)
    expect(preview).toHaveTextContent(/Half damage/i)

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: values.traits[0]!,
      monster: traitFacingHost,
    })
    expect(facing?.proseText).toContain('Dexterity Saving Throw')
  })

  it('keeps the saving throw group open on reset with save defaults and omits save after reset without save', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()

    const withSaveDefaults = formRef.current!.getValues()
    act(() => {
      formRef.current!.reset(withSaveDefaults)
    })
    expect(screen.queryByRole('button', { name: 'Add saving throw' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0.save')).toMatchObject({
      effects: [],
      outcomes: [
        { result: 'failed-save', effects: [] },
        { result: 'successful-save', effects: [] },
      ],
    })

    await user.click(screen.getByRole('button', { name: 'Remove saving throw' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.save')).toBeUndefined()
    })

    const withoutSaveDefaults = formRef.current!.getValues()
    act(() => {
      formRef.current!.reset(withoutSaveDefaults)
    })
    expect(screen.getByRole('button', { name: 'Add saving throw' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /Saving throw/i })).not.toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0.save')).toBeUndefined()
  })

  it('scopes failed-save damage to the death burst row when another trait is present', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    await acquireFlyby(user)
    await selectDeathBurstRow(user)

    await addFailedSaveDamage(user)

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const burstIndex = deathBurstTraitIndex(formRef.current!)
      expect(burstIndex).toBeGreaterThanOrEqual(0)
      const library = formRef.current?.getValues(`traits.${burstIndex}.save.effects`) as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')

      const traits = formRef.current!.getValues('traits') ?? []
      const otherTraits = traits.filter((_, index) => index !== burstIndex)
      for (const row of otherTraits) {
        expect(row).not.toHaveProperty('save')
      }

      const outcomes = readMonsterSaveOutcomes(
        formRef.current!.getValues(`traits.${burstIndex}.save.outcomes`),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expectLeadPreview()
  })

  it('keeps death burst save scoping after the trait row index changes via field-array move', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const traitsMoveRef: { current: ((from: number, to: number) => void) | null } = {
      current: null,
    }
    render(
      <Host
        formRef={formRef}
        traitsMoveRef={traitsMoveRef}
        formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })}
      />,
    )

    await acquireDeathBurst(user)
    await acquireFlyby(user)
    expect(formRef.current!.getValues('traits.0')).toMatchObject({ preset: 'death-burst' })
    expect(formRef.current!.getValues('traits.1')).toMatchObject({ preset: 'flyby' })

    act(() => {
      traitsMoveRef.current!(0, 1)
    })
    await waitFor(() => {
      expect(formRef.current!.getValues('traits.0')).toMatchObject({ preset: 'flyby' })
      expect(formRef.current!.getValues('traits.1')).toMatchObject({ preset: 'death-burst' })
    })

    await selectDeathBurstRow(user)
    await addFailedSaveDamage(user)

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const burstIndex = deathBurstTraitIndex(formRef.current!)
      expect(burstIndex).toBe(1)

      const library = formRef.current?.getValues('traits.1.save.effects') as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')
      expect(formRef.current?.getValues('traits.0.save')).toBeUndefined()

      const outcomes = readMonsterSaveOutcomes(formRef.current!.getValues('traits.1.save.outcomes'))
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expectLeadPreview()
  })

  it('removes the library definition and every outcome reference when failed-save damage is removed', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    await addFailedSaveDamage(user)

    let effectId: string | undefined
    await waitFor(() => {
      const library = formRef.current?.getValues('traits.0.save.effects') as unknown[]
      expect(library).toHaveLength(1)
      effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')
    })

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: /^Remove Damage/i }))

    await waitFor(() => {
      const library = formRef.current?.getValues('traits.0.save.effects') as unknown[]
      expect(library).toHaveLength(0)

      const outcomes = readMonsterSaveOutcomes(formRef.current!.getValues('traits.0.save.outcomes'))
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([])
      expect(success?.effects).toEqual([])

      const allEffects = JSON.stringify(formRef.current!.getValues())
      expect(allEffects).not.toContain(effectId!)
    })
    expectLeadPreview()
  })
})
