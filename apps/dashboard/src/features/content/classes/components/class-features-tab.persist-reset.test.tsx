/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act, useEffect, useRef } from 'react'
import { FormProvider, useForm, useFormContext, type UseFormReturn } from 'react-hook-form'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { registerFormSessionBaseline, useFormBodyUnsaved } from '@rpg/ui/form'

import { makeContentFormCtx } from '../../lib/fixtures/content-form-ctx'
import {
  consumeContentFormPersistBaselineReset,
  endContentFormPersistAcknowledgedResetEpoch,
  markContentFormPersistBaselineReset,
} from '../../lib/forms/shells/submit/content-form-persist-baseline-reset.lib'
import type { ClassFormValues } from '../lib/class-form-fields'
import { ClassFeaturesTab } from './class-features-tab'
import {
  isFeatureLevelNormalizeSettled,
  shouldSkipFeatureLevelNormalizeOrder,
} from '../lib/class-features-tab-level-normalize.lib'

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal)
})

function UnsavedProbe() {
  const unsaved = useFormBodyUnsaved()
  return <output data-testid="has-unsaved">{String(unsaved)}</output>
}

function FormApiCapture({ onReady }: { onReady: (form: UseFormReturn<ClassFormValues>) => void }) {
  const form = useFormContext<ClassFormValues>()
  useEffect(() => {
    onReady(form)
  }, [form, onReady])
  return null
}

function PersistResetHarness({
  defaultValues,
  onFormReady,
}: {
  defaultValues: ClassFormValues
  onFormReady?: (form: UseFormReturn<ClassFormValues>) => void
}) {
  const form = useForm<ClassFormValues>({ defaultValues })
  const registeredBaselineRef = useRef(false)
  if (!registeredBaselineRef.current) {
    registerFormSessionBaseline(form, defaultValues)
    registeredBaselineRef.current = true
  }

  return (
    <MemoryRouter>
      <FormProvider {...form}>
        {onFormReady ? <FormApiCapture onReady={onFormReady} /> : null}
        <UnsavedProbe />
        <ClassFeaturesTab formCtx={makeContentFormCtx()} />
      </FormProvider>
    </MemoryRouter>
  )
}

function featureNames(form: UseFormReturn<ClassFormValues>): string[] {
  return form.getValues('features').map((row) => row.name)
}

describe('isFeatureLevelNormalizeSettled', () => {
  it('is false while live level diverges from layout-resynced ref (stale watch scenario)', () => {
    const map = new Map<string, number | string>([['field-b', 12]])
    expect(isFeatureLevelNormalizeSettled(map, 'field-b', 1)).toBe(false)
  })

  it('is true when ref matches live getValues level after baseline resync', () => {
    const map = new Map<string, number | string>([['field-b', 12]])
    expect(isFeatureLevelNormalizeSettled(map, 'field-b', 12)).toBe(true)
  })
})

describe('shouldSkipFeatureLevelNormalizeOrder', () => {
  const sessionBaseline = {
    features: [{ id: 'f-b', level: 12 }],
  }

  it('skips when live level is not user-touched even if a stale watched level diverges', () => {
    const getFieldState = vi.fn(() => ({ isTouched: false }))
    const form = { getFieldState } as unknown as UseFormReturn<ClassFormValues>

    expect(
      shouldSkipFeatureLevelNormalizeOrder(form, {
        sessionBaseline,
        selectedIndex: 1,
        selectedLevel: 12,
        featureRowId: 'field-b',
        liveRow: { id: 'f-b', level: 12 } as unknown as ClassFormValues['features'][number],
      }),
    ).toBe(true)
    expect(getFieldState).toHaveBeenCalledWith('features.1.level')
  })

  it('skips when the watched level already matches the session baseline row', () => {
    const form = {
      getFieldState: vi.fn(() => ({ isTouched: true })),
    } as unknown as UseFormReturn<ClassFormValues>

    expect(
      shouldSkipFeatureLevelNormalizeOrder(form, {
        sessionBaseline,
        selectedIndex: 1,
        selectedLevel: 12,
        featureRowId: 'field-b',
        liveRow: { id: 'f-b', level: 12 } as unknown as ClassFormValues['features'][number],
      }),
    ).toBe(true)
  })

  it('does not skip when the level change is user-touched and diverges from baseline', () => {
    const form = {
      getFieldState: vi.fn(() => ({ isTouched: true })),
    } as unknown as UseFormReturn<ClassFormValues>

    expect(
      shouldSkipFeatureLevelNormalizeOrder(form, {
        sessionBaseline,
        selectedIndex: 1,
        selectedLevel: 1,
        featureRowId: 'field-b',
        liveRow: { id: 'f-b', level: 1 } as unknown as ClassFormValues['features'][number],
      }),
    ).toBe(false)
  })
})

describe('ClassFeaturesTab persist baseline reset', () => {
  it('does not leave the body unsaved after a level reorder is undone by persist reset', async () => {
    const user = userEvent.setup()
    const baseline = {
      name: 'Fighter',
      slug: 'fighter',
      features: [
        {
          kind: 'custom',
          id: 'f-a',
          name: 'A',
          level: 1,
          description: '',
          grantGroups: [],
          available: true,
          tables: [],
        },
        {
          kind: 'custom',
          id: 'f-b',
          name: 'B',
          level: 12,
          description: '',
          grantGroups: [],
          available: true,
          tables: [],
        },
        {
          kind: 'custom',
          id: 'f-c',
          name: 'C',
          level: 1,
          description: '',
          grantGroups: [],
          available: true,
          tables: [],
        },
      ],
    } as unknown as ClassFormValues

    let formApi: UseFormReturn<ClassFormValues> | undefined

    render(
      <PersistResetHarness
        defaultValues={baseline}
        onFormReady={(form) => {
          formApi = form
        }}
      />,
    )

    await waitFor(() => expect(formApi).toBeDefined())

    const list = within(screen.getByRole('navigation', { name: 'Features' }))
    await user.click(list.getByRole('button', { name: /Level 12 B/i }))

    const form = formApi!
    act(() => {
      form.setValue('features.1.level', '1', { shouldDirty: true, shouldTouch: true })
    })

    await waitFor(() => {
      expect(featureNames(form)).toEqual(['A', 'C', 'B'])
    })

    act(() => {
      const acknowledged = structuredClone(baseline)
      markContentFormPersistBaselineReset(form, acknowledged as Record<string, unknown>)
      form.reset(acknowledged)
      consumeContentFormPersistBaselineReset(form)
      endContentFormPersistAcknowledgedResetEpoch(form)
    })

    await waitFor(() => {
      expect(featureNames(form)).toEqual(['A', 'B', 'C'])
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
  })
})
