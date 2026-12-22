import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SENSE_SET_ID } from '@rpg/contracts'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import type * as VocabularyFeature from '@/features/vocabulary'
import { renderWithProviders } from '@/test/render'

import type { ContentFormCtx } from '../../../../../../lib/forms/registry/content-form-registry'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../../../lib/form/monster-form-values'
import { MONSTER_ADD_SENSE_LABEL } from '../../../../../lib/creature-details/monster-creature-details-form-labels'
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

const dragonSenseCtx: ContentFormCtx = {
  campaignId: 'campaign-1',
  skillCatalogStatus: 'ready',
  equipmentCatalogStatus: 'ready',
  senseVocabulary: {
    activeIds: new Set(['darkvision', 'blindsight']),
    labelById: { darkvision: 'Darkvision', blindsight: 'Blindsight' },
  },
  creatureTypeVocabulary: {
    activeIds: new Set(['dragon']),
    labelById: { dragon: 'Dragon' },
    languageAffinitiesById: {},
    monsterRecommendationsById: {
      dragon: { senseIds: ['darkvision', 'blindsight'] },
    },
  },
}

function Harness({
  defaultValues,
  ctx = senseCtx,
}: {
  defaultValues: Partial<MonsterFormValues>
  ctx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({ defaultValues: defaultValues as MonsterFormValues })
  return (
    <FormProvider {...form}>
      <MonsterCreatureDetailsSensesSlot ctx={ctx} />
      <SenseRangeProbe />
    </FormProvider>
  )
}

function renderHarness(defaultValues: Partial<MonsterFormValues>, ctx: ContentFormCtx = senseCtx) {
  return renderWithProviders(<Harness defaultValues={defaultValues} ctx={ctx} />)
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
    renderHarness({
      senses: [{ type: 'darkvision', range: 60 }],
    })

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

describe('MonsterCreatureDetailsSensesSlot creature-type recommendations', () => {
  it('shows a recommendation group for dragon with no selected senses', () => {
    renderHarness(
      {
        ...resolveMonsterCreateDefaultValues(),
        creatureType: 'dragon',
        senses: [],
      },
      dragonSenseCtx,
    )

    expect(screen.getByText('Recommended for Dragon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Darkvision' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add Blindsight' })).toBeInTheDocument()

    expect(screen.getByRole('combobox', { name: MONSTER_ADD_SENSE_LABEL })).toBeInTheDocument()
  })

  it('hides recommendation after a sense is added via quick-add', async () => {
    const user = userEvent.setup()
    renderHarness(
      {
        ...resolveMonsterCreateDefaultValues(),
        creatureType: 'dragon',
        senses: [],
      },
      dragonSenseCtx,
    )

    await user.click(screen.getByRole('button', { name: 'Add Darkvision' }))
    expect(screen.queryByRole('button', { name: 'Add Darkvision' })).not.toBeInTheDocument()
    expect(screen.getByText('Darkvision')).toBeInTheDocument()
  })

  it('suppresses recommendations after any sense row is present', () => {
    renderHarness(
      {
        ...resolveMonsterCreateDefaultValues(),
        creatureType: 'dragon',
        senses: [{ type: 'blindsight' }],
      },
      dragonSenseCtx,
    )

    expect(screen.queryByText('Recommended for Dragon')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Darkvision' })).not.toBeInTheDocument()
  })
})
