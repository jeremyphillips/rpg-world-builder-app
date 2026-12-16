import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SENSE_SET_ID } from '@rpg/contracts'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import type * as VocabularyFeature from '@/features/vocabulary'
import type { ContentFormCtx } from '../../../../../../lib/forms/registry/content-form-registry'
import type { MonsterFormValues } from '../../../../../lib/form/monster-form-values'
import { MonsterCreatureDetailsSensesSlot } from '../senses.slot'

vi.mock('@/features/vocabulary', async (importOriginal) => {
  const vocabulary = await importOriginal<typeof VocabularyFeature>()
  return {
    ...vocabulary,
    useVocabularySet: () => ({
      data: vocabulary.buildSeedVocabulary(SENSE_SET_ID, (set) => set),
      isPending: false,
      isError: false,
    }),
  }
})

const senseCtx: ContentFormCtx = {
  campaignId: 'campaign-1',
  skillCatalogStatus: 'ready',
  equipmentCatalogStatus: 'ready',
  senseVocabulary: {
    activeIds: new Set(['blindsight']),
    labelById: { blindsight: 'Blindsight' },
  },
}

function Harness({ defaultValues }: { defaultValues: Partial<MonsterFormValues> }) {
  const form = useForm<MonsterFormValues>({ defaultValues: defaultValues as MonsterFormValues })
  return (
    <FormProvider {...form}>
      <MonsterCreatureDetailsSensesSlot ctx={senseCtx} />
      <SenseRangeProbe />
    </FormProvider>
  )
}

function SenseRangeProbe() {
  const range = useFormContext<MonsterFormValues>().watch('senses.0.range')
  return <output data-testid="sense-range">{range === undefined ? 'unset' : String(range)}</output>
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

describe('MonsterCreatureDetailsSensesSlot range clear', () => {
  it('does not use a -1 cleared-range sentinel in module source', () => {
    const modulePath = join(dirname(fileURLToPath(import.meta.url)), '../senses.slot.tsx')
    const source = readFileSync(modulePath, 'utf8')
    expect(source).not.toContain('CLEARED_RANGE')
    expect(source).not.toContain('clearableAmountOptions')
  })

  it('clears a populated sense range to undefined via the select empty choice', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        defaultValues={{
          senses: [{ type: 'darkvision', range: 60 }],
        }}
      />,
    )

    expect(screen.getByTestId('sense-range')).toHaveTextContent('60')

    const amount = screen.getByRole('combobox', { name: 'Darkvision range value' })
    await user.click(amount)
    const listbox = await screen.findByRole('listbox')
    await user.click(within(listbox).getByRole('option', { name: '—' }))

    await waitFor(() => {
      expect(screen.getByTestId('sense-range')).toHaveTextContent('unset')
    })
    expect(amount).toHaveTextContent('—')
  })
})
