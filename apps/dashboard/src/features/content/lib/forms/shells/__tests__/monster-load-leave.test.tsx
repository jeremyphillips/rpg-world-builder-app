import { useLayoutEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { emptyContentMediaSchema } from '@rpg/contracts'
import { TabbedForm, getFormSessionBaseline, useFormBodyUnsaved } from '@rpg/ui/form'
import { useFormContext } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { monsterFormDef } from '@/features/content/monsters/lib/form/monster-form-def'
import {
  buildMonsterInput,
  resolveMonsterCreateDefaultValues,
} from '@/features/content/monsters/lib/form/monster-form-values'
import { renderWithDataRouter } from '@/lib/test-router'

import { makeContentFormCtx } from '../../../fixtures/content-form-ctx'
import type { AnyContentFormDef } from '../../registry/content-form-registry'
import { buildFormSaveLifecyclePathDivergenceReport } from '../../save-diagnostics/form-save-lifecycle-divergence.lib'
import { loadContentEditFormState } from '../edit/content-edit-load'
import { ContentFormFooter } from '../layout/content-form-footer'

function BodyDirtyProbe({ onDirty }: { onDirty: (details: unknown) => void }) {
  const form = useFormContext()
  const dirty = useFormBodyUnsaved()

  useLayoutEffect(() => {
    if (!dirty) return
    const session = getFormSessionBaseline(form.control)
    onDirty({
      dirtyFields: form.formState.dirtyFields,
      rawDifferences: buildFormSaveLifecyclePathDivergenceReport({
        baseline: session?.baseline ?? form.formState.defaultValues,
        settledLive: form.getValues(),
        items: session?.items,
      }),
    })
  }, [dirty, form, onDirty])

  return null
}

it('leaves a newly created monster editor without prompting when untouched', async () => {
  const input = buildMonsterInput(
    {
      ...resolveMonsterCreateDefaultValues(),
      name: 'New monster',
      sizes: ['small'],
      equipment: [
        { entryId: 'dagger', equipmentId: 'srd-cc-5.2.1:dagger', quantity: 1, equipped: true },
      ],
      actions: [{ id: 'dagger', kind: 'weapon', equipmentEntryId: 'dagger' }],
    },
    undefined,
    'draft',
  )
  const entity = { ...input, id: 'new-monster', catalogLayer: 'homebrew', status: 'draft' } as const
  const ctx = makeContentFormCtx()
  const loaded = loadContentEditFormState({
    def: monsterFormDef as AnyContentFormDef,
    entity,
    optionsCtx: ctx,
    formCtx: ctx,
    campaignId: ctx.campaignId ?? 'campaign-1',
    entityId: entity.id,
  })
  let firstDirty: unknown
  const recordDirty = (details: unknown) => {
    firstDirty ??= details
  }

  const queryClient = new QueryClient({ defaultOptions: { queries: { enabled: false } } })
  const valueSyncs =
    typeof monsterFormDef.valueSyncs === 'function'
      ? monsterFormDef.valueSyncs(loaded.layoutCtx)
      : (monsterFormDef.valueSyncs ?? [])
  renderWithDataRouter(
    [
      {
        path: '/edit',
        element: (
          <QueryClientProvider client={queryClient}>
            <Link to="/away">Leave editor</Link>
            <TabbedForm
              schema={loaded.schema}
              tabs={monsterFormDef.buildTabs!(loaded.layoutCtx)}
              defaultValues={{ ...loaded.defaultValues, media: emptyContentMediaSchema }}
              valueSyncs={valueSyncs}
              onSubmit={vi.fn()}
              footer={(form) => (
                <>
                  <BodyDirtyProbe onDirty={recordDirty} />
                  <ContentFormFooter
                    mode="edit"
                    form={form}
                    pending={false}
                    submitLabel="Save changes"
                  />
                </>
              )}
            />
          </QueryClientProvider>
        ),
      },
      { path: '/away', element: <h1>Outside monster editor</h1> },
    ],
    { initialEntries: ['/edit'] },
  )

  const saveEnabled = !screen.getByRole('button', { name: 'Save changes' }).hasAttribute('disabled')
  await userEvent.setup().click(screen.getByRole('link', { name: 'Leave editor' }))

  expect({
    leftEditor: screen.queryByRole('heading', { name: 'Outside monster editor' }) !== null,
    leaveDialog: screen.queryByRole('alertdialog') !== null,
    saveEnabled,
    firstDirty,
  }).toEqual({ leftEditor: true, leaveDialog: false, saveEnabled: false, firstDirty: undefined })
})
