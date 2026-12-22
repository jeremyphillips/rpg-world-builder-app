import { useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { buildSeedCreatureTypeVocabulary } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { monsterFormTestValues } from '../../../../lib/form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { MonsterActionSections } from '../action-sections'

const ctx = {
  entityCatalogLayer: 'homebrew',
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  spellCatalogStatus: 'ready',
  creatureTypeVocabulary: buildSeedCreatureTypeVocabulary(),
} as ContentFormCtx

function Host({
  values,
  formRef,
}: {
  values: MonsterFormValues
  formRef: { current: UseFormReturn<MonsterFormValues> | null }
}) {
  const form = useForm<MonsterFormValues>({
    shouldUnregister: true,
    defaultValues: structuredClone(values),
  })
  useEffect(() => {
    formRef.current = form
  }, [form, formRef])
  return (
    <FormProvider {...form}>
      <RegisterCreatureTypeFields />
      <MonsterActionSections ctx={ctx} />
    </FormProvider>
  )
}

function RegisterCreatureTypeFields() {
  const { register } = useFormContext<MonsterFormValues>()
  register('creatureType')
  register('alignment')
  return null
}

describe('Monster action creature type recommendations', () => {
  it('offers Choose Breath Weapon for Dragon and closes without a draft on cancel', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const values = monsterFormTestValues({
      name: 'Dragon Test',
      creatureType: 'dragon',
      actions: [],
    })

    render(<Host values={values} formRef={formRef} />)

    const choose = screen.getByRole('button', { name: 'Choose Breath Weapon' })
    expect(screen.getByText('Recommended for Dragon')).toBeInTheDocument()
    await user.click(choose)

    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument()
    })
    expect(screen.getByRole('menuitem', { name: /Fire Breath/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back to all options' })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
    expect(formRef.current?.getValues('actions')).toEqual([])
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Choose Breath Weapon' }),
    )
  })

  it('suppresses after adding a breath preset and keeps authored data when creature type changes', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const values = monsterFormTestValues({
      name: 'Dragon Test',
      creatureType: 'dragon',
      actions: [],
      alignment: 'le',
    })

    render(<Host values={values} formRef={formRef} />)

    await user.click(screen.getByRole('button', { name: 'Choose Breath Weapon' }))
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument())
    await user.click(screen.getByRole('menuitem', { name: /Fire Breath/i }))

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Choose Breath Weapon' })).not.toBeInTheDocument()
    })
    expect(formRef.current?.getValues('actions')).toHaveLength(1)

    formRef.current?.setValue('creatureType', 'beast', { shouldDirty: true })
    await waitFor(() => {
      expect(formRef.current?.getValues('alignment')).toBe('le')
      expect(formRef.current?.getValues('actions')).toHaveLength(1)
    })
  })

  it('does not suppress when a custom Breath name is the only actions row', async () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const values = monsterFormTestValues({
      name: 'Dragon Test',
      creatureType: 'dragon',
      actions: [{ id: 'custom-breath', kind: 'custom', name: 'Breath' }],
    })

    render(<Host values={values} formRef={formRef} />)

    expect(screen.getByRole('button', { name: 'Choose Breath Weapon' })).toBeInTheDocument()
  })
})
