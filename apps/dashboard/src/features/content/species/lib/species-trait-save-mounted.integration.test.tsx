/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormItems, FormValueSyncEffects } from '@rpg/ui/form'
import { FormProvider, useController, useForm, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { createSaveTraitRow } from '../../lib/creature-traits/creature-trait-add-menu'
import { SAVING_THROW_SECTION_LEGEND } from '../../lib/forms/mechanics/save-authoring/saving-throw-field-copy'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'

import { speciesFormDef } from './species-form-def'
import { traitsFromFormValues } from './species-trait-form-values'
import { traitItemFields } from './species-trait-form-fields'
import type { TraitRowForm } from './species-trait-form-schema'

const ctx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

const valueSyncs =
  typeof speciesFormDef.valueSyncs === 'function'
    ? speciesFormDef.valueSyncs(ctx)
    : (speciesFormDef.valueSyncs ?? [])

function RetainedTraitFields({ namePrefix }: { namePrefix: string }) {
  useController({ name: `${namePrefix}.id`, shouldUnregister: false })
  useController({ name: `${namePrefix}.kind`, shouldUnregister: false })
  useController({ name: `${namePrefix}.name`, shouldUnregister: false })
  useController({ name: `${namePrefix}.resolution`, shouldUnregister: false })
  return null
}

function SpeciesSaveTraitHost({
  formRef,
}: {
  formRef: { current: UseFormReturn<{ traits: TraitRowForm[] }> | null }
}) {
  const row = {
    ...createSaveTraitRow('stench'),
    id: 'stench',
    kind: 'save',
    available: true,
    overrideDisplay: false,
    grantGroups: [],
    name: 'Stench',
    resolution: {
      ...(createSaveTraitRow('stench').resolution as object),
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: {
          kind: 'ability',
          reference: { kind: 'ability', ability: 'con' },
          proficient: true,
        },
      },
    },
  } as unknown as TraitRowForm
  const form = useForm<{ traits: TraitRowForm[] }>({
    defaultValues: { traits: [row] },
    shouldUnregister: true,
  })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <FormProvider {...form}>
      <FormValueSyncEffects valueSyncs={valueSyncs} />
      <RetainedTraitFields namePrefix="traits.0" />
      <FormItems items={traitItemFields(ctx)} idPrefix="species-trait" namePrefix="traits.0" />
    </FormProvider>
  )
}

describe('species save trait mounted authoring', () => {
  it('renders envelope save chrome with character preview context', () => {
    const formRef: { current: UseFormReturn<{ traits: TraitRowForm[] }> | null } = {
      current: null,
    }
    render(<SpeciesSaveTraitHost formRef={formRef} />)
    expect(screen.getByRole('group', { name: SAVING_THROW_SECTION_LEGEND })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /^Target ability$/i })).toBeInTheDocument()
  })

  it('clears inactive targeting paths when switching a mounted Save in both directions', async () => {
    const formRef: { current: UseFormReturn<{ traits: TraitRowForm[] }> | null } = {
      current: null,
    }
    render(<SpeciesSaveTraitHost formRef={formRef} />)
    const form = formRef.current!
    const path = 'traits.0.resolution' as const
    const user = userEvent.setup()

    expect(form.getValues('traits.0.kind')).toBe('save')
    expect(form.getValues(path)).toMatchObject({
      selectionMode: 'targets',
      target: { kind: 'creature' },
    })

    await user.click(screen.getByRole('button', { name: 'Area from self' }))
    await waitFor(() => expect(form.getValues(`${path}.target`)).toBeUndefined())
    await act(async () => {
      form.setValue(`${path}.areaOfEffect`, {
        shape: 'emanation',
        radius: { value: 10, unit: 'ft' },
      })
    })
    expect(form.getValues(path)).toMatchObject({
      selectionMode: 'self',
      areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
    })

    await user.click(screen.getByRole('button', { name: 'Selected targets' }))
    await waitFor(() => expect(form.getValues(`${path}.areaOfEffect`)).toBeUndefined())
    await act(async () => {
      form.setValue(`${path}.target`, {
        count: 1,
        kind: 'creature',
        proximity: { kind: 'reach' },
      })
    })
    const [stored] = traitsFromFormValues(form.getValues('traits'))
    expect(stored).toMatchObject({
      id: 'stench',
      kind: 'save',
      resolution: {
        selectionMode: 'targets',
        target: { kind: 'creature', count: 1 },
        method: { kind: 'saving-throw', ability: 'con' },
      },
    })
    expect(stored).not.toHaveProperty('resolution.areaOfEffect')
  })
})
