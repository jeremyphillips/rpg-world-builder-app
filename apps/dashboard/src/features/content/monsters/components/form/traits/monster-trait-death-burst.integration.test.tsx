/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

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
  formCtx,
}: {
  values?: MonsterFormValues
  formRef?: { current: UseFormReturn<MonsterFormValues> | null }
  formCtx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: values ?? { ...resolveMonsterCreateDefaultValues(), name: 'Magmin' },
  })
  useEffect(() => {
    if (formRef) formRef.current = form
  }, [form, formRef])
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

describe('death burst trait save disclosure', () => {
  it('opens the saving throw group by default and omits save after remove', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Death Burst/ }))

    expect(screen.getByRole('button', { name: 'Add saving throw' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add saving throw' }))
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

    await user.click(screen.getByRole('button', { name: 'Remove saving throw' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.save')).toBeUndefined()
    })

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
  })

  it('previews only the lead sentence for an incomplete save and blocks publish', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Death Burst/ }))

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: formRef.current!.getValues('traits.0'),
      monster: traitFacingHost,
    })
    expect(facing?.proseText).toBe('The magmin explodes when it dies.')
    expect(facing?.proseText).not.toMatch(/Saving Throw/i)

    await user.click(screen.getByRole('button', { name: 'Add saving throw' }))
    expect(() => buildMonsterInput(formRef.current!.getValues(), undefined, 'publish')).toThrow()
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
})
