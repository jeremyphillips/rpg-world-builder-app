/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { FormProvider, useForm, type DefaultValues, type UseFormReturn } from 'react-hook-form'
import {
  FormSessionBaselineProvider,
  useFormBodyUnsaved,
  useSchemaFormBaseline,
} from '@rpg/ui/form'
import { makeEquipment } from '@/test/fixtures/factories'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { makeContentFormCtx } from '../../../../../lib/fixtures/content-form-ctx'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import {
  monsterToFormValues,
  type MonsterFormValues,
} from '../../../../lib/form/monster-form-values'
import { MonsterActionSections } from '../action-sections'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
})

type AvailabilitySeed = 'omitted' | 'true' | 'false'

function UnsavedProbe() {
  const unsaved = useFormBodyUnsaved()
  return <output data-testid="has-unsaved">{String(unsaved)}</output>
}

function BaselineHost({
  defaultValues,
  formCtx,
  onReady,
}: {
  defaultValues: DefaultValues<MonsterFormValues>
  formCtx: ContentFormCtx
  onReady: (form: UseFormReturn<MonsterFormValues>) => void
}) {
  const form = useForm<MonsterFormValues>({ defaultValues })
  const session = useSchemaFormBaseline<MonsterFormValues>(form, defaultValues)
  useEffect(() => {
    onReady(form)
  }, [form, onReady])

  return (
    <MemoryRouter>
      <FormProvider {...form}>
        <FormSessionBaselineProvider value={session}>
          <MonsterActionSections ctx={formCtx} />
          <UnsavedProbe />
        </FormSessionBaselineProvider>
      </FormProvider>
    </MemoryRouter>
  )
}

function applyAvailabilitySeed<T extends { available?: boolean }>(
  row: T,
  seed: AvailabilitySeed,
): T {
  const next = { ...row }
  if (seed === 'omitted') delete next.available
  else next.available = seed === 'true'
  return next
}

function skeletonShortswordFixture(seed: AvailabilitySeed) {
  const entity = getMonsterBySlug('srd-cc-5.2.1', 'skeleton')
  const values = monsterToFormValues(entity)
  const index = values.actions.findIndex((row) => row.id === 'shortsword')
  if (index < 0) throw new Error('skeleton shortsword action missing from catalog seed')
  const shortswordRow = applyAvailabilitySeed(values.actions[index]!, seed)
  values.actions = [shortswordRow]
  return {
    values,
    valuePath: `actions.0` as const,
    overflowName: /Actions for Shortsword/i,
    listButtonName: /Shortsword/i,
    persistedIds: { actions: values.actions.map((row) => row.id) },
  }
}

async function selectRow(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const buttons = screen.getAllByRole('button', { name })
  await user.click(buttons[0]!)
}

const skeletonShortswordEquipment = makeEquipment({
  id: 'srd-cc-5.2.1:shortsword',
  kind: 'weapon',
  name: 'Shortsword',
  damage: { dice: { count: 1, faces: 6 } },
  damageType: 'piercing',
})

describe('MonsterActionSections campaign availability menu', () => {
  it.each(['omitted', 'true', 'false'] as const)(
    'toggles skeleton shortsword availability from the overflow menu (%s seed)',
    async (seed) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
      const user = userEvent.setup()
      const fixture = skeletonShortswordFixture(seed)
      let form!: UseFormReturn<MonsterFormValues>
      const formCtx = {
        ...makeContentFormCtx(),
        entityCatalogLayer: 'system',
        equipmentCatalogStatus: 'ready',
        equipmentCatalogById: new Map([
          [skeletonShortswordEquipment.id, skeletonShortswordEquipment],
        ]),
        persistedIdentityRowIdsByPath: fixture.persistedIds,
      } as ContentFormCtx

      render(
        <BaselineHost
          defaultValues={fixture.values}
          formCtx={formCtx}
          onReady={(next) => {
            form = next
          }}
        />,
      )

      const showUnavailable = screen.queryByRole('button', {
        name: /Show all campaign availability states/i,
      })
      if (showUnavailable) await user.click(showUnavailable)

      await waitFor(() => {
        expect(
          screen.getAllByRole('button', { name: fixture.listButtonName }).length,
        ).toBeGreaterThan(0)
      })

      await selectRow(user, fixture.listButtonName)
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')

      await user.click(screen.getByRole('button', { name: fixture.overflowName }))
      const toggle = screen.getByRole('switch', { name: 'Available in campaign' })
      const wasChecked = toggle.getAttribute('aria-checked') === 'true'
      await user.click(toggle)
      await waitFor(() => {
        const available = form.getValues(`${fixture.valuePath}.available`)
        if (wasChecked) expect(available).toBe(false)
        else expect(available).toBeUndefined()
      })
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')
      expect(fetchSpy).not.toHaveBeenCalled()
      fetchSpy.mockRestore()
    },
  )

  it('does not open a campaign availability dialog for boolean monster actions', async () => {
    const user = userEvent.setup()
    const fixture = skeletonShortswordFixture('omitted')
    const formCtx = {
      ...makeContentFormCtx(),
      entityCatalogLayer: 'system',
      equipmentCatalogStatus: 'ready',
      equipmentCatalogById: new Map([
        [skeletonShortswordEquipment.id, skeletonShortswordEquipment],
      ]),
      persistedIdentityRowIdsByPath: fixture.persistedIds,
    } as ContentFormCtx

    render(<BaselineHost defaultValues={fixture.values} formCtx={formCtx} onReady={() => {}} />)

    await selectRow(user, fixture.listButtonName)
    await user.click(screen.getByRole('button', { name: fixture.overflowName }))
    expect(
      screen.queryByRole('menuitem', { name: 'Campaign availability' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Available in campaign' })).toBeInTheDocument()
  })
})
