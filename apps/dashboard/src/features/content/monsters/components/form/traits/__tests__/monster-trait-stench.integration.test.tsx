/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { makeContentFormCtx } from '../../../../../lib/fixtures/content-form-ctx'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../../lib/form/monster-form-values'
import { normalizeMonsterFormValues } from '../../../../lib/form/normalize-monster-form-values'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../../../../lib/presentation/resolve-trait-stat-block-rules-facing'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { MonsterTraitsEditor } from '../traits-editor'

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
  name: 'Hezrou',
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
}

function stenchTraitValues(): MonsterFormValues {
  const values = resolveMonsterCreateDefaultValues()
  values.name = 'Hezrou'
  values.traits = [
    {
      id: 'stench',
      definitionId: 'stench',
      radius: 10,
      successImmunity: false,
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: { kind: 'fixed', dc: 11 },
      },
    },
  ]
  return values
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
    defaultValues: values ?? stenchTraitValues(),
  })
  useEffect(() => {
    if (formRef) formRef.current = form
  }, [form, formRef])
  const ctx: ContentFormCtx =
    formCtx ?? makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1', entityCatalogLayer: 'homebrew' })
  return (
    <FormProvider {...form}>
      <MonsterTraitsEditor ctx={ctx} />
    </FormProvider>
  )
}

describe('monster trait stench mounted preview', () => {
  it('keeps preview aligned when success immunity is toggled', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    const panel = screen.getByText('Preview').closest('.ui-panel')
    expect(panel).toBeTruthy()
    expect(panel).toHaveTextContent(/Poisoned/i)

    await user.click(screen.getByRole('checkbox', { name: /Immunity on success/i }))

    await waitFor(() => {
      const row = formRef.current!.getValues('traits.0')
      expect(row).toMatchObject({ definitionId: 'stench', successImmunity: true })
      const facing = resolveTraitStatBlockRulesFacingForFormRow({
        row,
        monster: traitFacingHost,
      })
      expect(facing?.proseText).toMatch(/immune to this creature's Stench/i)
      expect(panel).toHaveTextContent(/immune to this creature's Stench/i)
    })

    const values = formRef.current!.getValues()
    const saved = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
    const draft = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(draft.traits).toEqual(saved.traits)
    expect(within(panel as HTMLElement).getByText(/Saving Throw/i)).toBeInTheDocument()
  })
})
