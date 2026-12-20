import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import {
  FormSessionBaselineProvider,
  useFormBodyUnsaved,
  useSchemaFormBaseline,
} from '@rpg/ui/form'

import { useMasterDetailArray } from '../use-master-detail-array'

type FeatureRow = { name: string; level?: number }

function createFormWrapper<T extends FieldValues>(defaultValues: DefaultValues<T>) {
  const holder: { form?: UseFormReturn<T, unknown, T> } = {}

  function Wrapper({ children }: { children: ReactNode }) {
    const form = useForm<T>({ defaultValues })
    useEffect(() => {
      holder.form = form
    }, [form])
    return <FormProvider {...form}>{children}</FormProvider>
  }

  return {
    Wrapper,
    getForm: () => {
      if (!holder.form) throw new Error('Form not initialized')
      return holder.form
    },
  }
}

function Wrapper({ children }: { children: ReactNode }) {
  const form = useForm({ defaultValues: { features: [] as FeatureRow[] } })
  return <FormProvider {...form}>{children}</FormProvider>
}

const makeDefaults = () => ({ name: '', level: 1 })

function setup() {
  return renderHook(() => useMasterDetailArray('features', makeDefaults), { wrapper: Wrapper })
}

describe('useMasterDetailArray', () => {
  it('exposes lastAddedFieldId after handleAdd and clears only for matching acknowledgeAcquisition', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    const addedFieldId = result.current.lastAddedFieldId
    expect(addedFieldId).toBeTruthy()

    act(() => result.current.acknowledgeAcquisition('wrong-id'))
    expect(result.current.lastAddedFieldId).toBe(addedFieldId)

    act(() => result.current.acknowledgeAcquisition(addedFieldId!))
    expect(result.current.lastAddedFieldId).toBeNull()
  })

  it('starts empty with no selection', () => {
    const { result } = setup()
    expect(result.current.fields).toHaveLength(0)
    expect(result.current.selectedIndex).toBeNull()
  })

  it('appends a row and selects it', () => {
    const { result } = setup()

    act(() => result.current.handleAdd())
    expect(result.current.fields).toHaveLength(1)
    expect(result.current.selectedIndex).toBe(0)

    act(() => result.current.handleAdd())
    expect(result.current.fields).toHaveLength(2)
    expect(result.current.selectedIndex).toBe(1)
  })

  it('selects a given index', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())

    act(() => result.current.select(0))
    expect(result.current.selectedIndex).toBe(0)
  })

  it('opens and dismisses the delete-confirmation flow without removing', () => {
    const { Wrapper } = createFormWrapper({ features: [{ name: 'Original' }] })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => result.current.requestRemove(0))
    expect(result.current.deleteIndex).toBe(0)

    act(() => result.current.cancelRemove())
    expect(result.current.deleteIndex).toBeNull()
    expect(result.current.fields).toHaveLength(1)
  })

  it('removes the original field after reordering during confirmation', () => {
    const { Wrapper } = createFormWrapper({
      features: [{ name: 'Original' }, { name: 'Remaining' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })
    const remainingId = result.current.fields[1]?.id

    act(() => result.current.requestRemove(0))
    act(() => result.current.move(0, 1))
    act(() => result.current.confirmRemove())

    expect(result.current.fields.map((field) => field.id)).toEqual([remainingId])
  })

  it('leaves replacement rows intact when a pending delete loses its field identity', () => {
    const { Wrapper } = createFormWrapper({ features: [{ name: 'Original' }] })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })
    act(() => result.current.requestRemove(0))

    act(() => result.current.replaceRows([{ name: 'Replacement' }]))
    const replacementId = result.current.fields[0]?.id
    expect(result.current.deleteIndex).toBeNull()
    act(() => result.current.confirmRemove())

    expect(result.current.fields.map((field) => field.id)).toEqual([replacementId])
  })

  it('leaves the surviving row intact when the pending target is removed elsewhere', () => {
    const { Wrapper } = createFormWrapper({ features: [{ name: 'Target' }, { name: 'Survivor' }] })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })
    const survivorId = result.current.fields[1]?.id

    act(() => result.current.requestRemove(0))
    act(() => result.current.removeAt(0))
    expect(result.current.deleteIndex).toBeNull()
    act(() => result.current.confirmRemove())

    expect(result.current.fields.map((field) => field.id)).toEqual([survivorId])
  })

  it('clamps selection when the selected row is confirmed for removal', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.select(2))

    act(() => result.current.requestRemove(2))
    act(() => result.current.confirmRemove())
    expect(result.current.fields).toHaveLength(2)
    expect(result.current.selectedIndex).toBe(1)
    expect(result.current.deleteIndex).toBeNull()
  })

  it('shifts selection down when an earlier row is removed', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.select(1))

    act(() => result.current.requestRemove(0))
    act(() => result.current.confirmRemove())
    expect(result.current.selectedIndex).toBe(0)
  })

  it('selects the next row when the selected first row is removed', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.select(0))

    act(() => result.current.requestRemove(0))
    act(() => result.current.confirmRemove())
    expect(result.current.fields).toHaveLength(1)
    expect(result.current.selectedIndex).toBe(0)
  })

  it('selects the next row when the selected middle row is removed', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.handleAdd())
    act(() => result.current.select(1))
    const nextFieldId = result.current.fields[2]?.id

    act(() => result.current.requestRemove(1))
    act(() => result.current.confirmRemove())
    expect(result.current.selectedFieldId).toBe(nextFieldId)
    expect(result.current.selectedIndex).toBe(1)
  })

  it('removes an untouched insertion without confirmation and clears selection', () => {
    const { result } = setup()
    act(() => result.current.handleAdd())

    act(() => result.current.requestRemove(0))
    expect(result.current.deleteIndex).toBeNull()
    expect(result.current.fields).toHaveLength(0)
    expect(result.current.selectedIndex).toBeNull()
  })

  it('ignores blank values registered after inserting the row', () => {
    const { Wrapper, getForm } = createFormWrapper({ features: [] as FeatureRow[] })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })
    act(() => result.current.handleAdd())
    act(() =>
      getForm().setValue('features.0', {
        ...makeDefaults(),
        usage: { kind: '' },
        rows: [],
      } as FeatureRow),
    )
    act(() => result.current.requestRemove(0))
    expect(result.current.deleteIndex).toBeNull()
    expect(result.current.fields).toHaveLength(0)
  })

  it('asks before deleting an edited insertion even after reordering', () => {
    const { Wrapper, getForm } = createFormWrapper({ features: [{ name: 'Existing' }] })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })
    act(() => result.current.handleAdd())
    act(() => getForm().setValue('features.1.name', 'Edited'))
    act(() => result.current.move(1, 0))
    act(() => result.current.requestRemove(0))
    expect(result.current.deleteIndex).toBe(0)
    expect(result.current.fields).toHaveLength(2)
  })

  it('reports row validation errors via hasRowError', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'Rage' }, { name: '' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => {
      getForm().setError('features.1.name', { type: 'required', message: 'Required' })
    })

    expect(result.current.hasRowError(0)).toBe(false)
    expect(result.current.hasRowError(1)).toBe(true)
  })

  it('auto-selects the first invalid row after submit', async () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'Rage' }, { name: '' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => {
      result.current.select(0)
      getForm().setError('features.1.name', { type: 'required', message: 'Required' })
    })

    await act(async () => {
      await getForm().handleSubmit(() => undefined)()
    })

    expect(result.current.selectedIndex).toBe(1)
  })

  it('exposes autoSelectFirstInvalid to jump to the first errored row', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'Rage' }, { name: '' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => {
      result.current.select(0)
      getForm().setError('features.1.name', { type: 'required', message: 'Required' })
    })

    act(() => {
      result.current.autoSelectFirstInvalid()
    })

    expect(result.current.selectedIndex).toBe(1)
  })

  it('moves a row and keeps the selection on the moved row by field id', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    const selectedFieldId = result.current.fields[0]?.id
    act(() => result.current.select(0))
    act(() => result.current.moveDown(0))

    expect(
      getForm()
        .getValues('features')
        .map((row) => row.name),
    ).toEqual(['B', 'A', 'C'])
    expect(result.current.selectedFieldId).toBe(selectedFieldId)
    expect(result.current.selectedIndex).toBe(1)
  })

  it('retains selection by field id after normalizeOrder moves a re-leveled row', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [
        { name: 'A', level: 1 },
        { name: 'B', level: 12 },
        { name: 'C', level: 1 },
      ],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => result.current.select(1))
    const selectedFieldId = result.current.selectedFieldId

    act(() => {
      getForm().setValue('features.1.level', 1, { shouldDirty: true })
    })

    act(() => {
      result.current.normalizeOrder(
        (left, right) =>
          ((left as FeatureRow).level ?? Number.POSITIVE_INFINITY) -
          ((right as FeatureRow).level ?? Number.POSITIVE_INFINITY),
        { appendFieldId: selectedFieldId ?? undefined },
      )
    })

    expect(result.current.selectedFieldId).toBe(selectedFieldId)
    expect(result.current.selectedIndex).toBe(2)
    expect(
      getForm()
        .getValues('features')
        .map((row) => row.name),
    ).toEqual(['A', 'C', 'B'])
  })

  it('does not move up the first row', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'A' }, { name: 'B' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => result.current.moveUp(0))

    expect(
      getForm()
        .getValues('features')
        .map((row) => row.name),
    ).toEqual(['A', 'B'])
  })

  it('does not move down the last row', () => {
    const { Wrapper, getForm } = createFormWrapper({
      features: [{ name: 'A' }, { name: 'B' }],
    })
    const { result } = renderHook(() => useMasterDetailArray('features', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => result.current.moveDown(1))

    expect(
      getForm()
        .getValues('features')
        .map((row) => row.name),
    ).toEqual(['A', 'B'])
  })

  it('reports row validation errors for nested dot paths via hasRowError', () => {
    type HeritageForm = {
      heritage: { options: FeatureRow[] }
    }

    const { Wrapper, getForm } = createFormWrapper<HeritageForm>({
      heritage: { options: [{ name: 'A' }, { name: '' }] },
    })

    const { result } = renderHook(() => useMasterDetailArray('heritage.options', makeDefaults), {
      wrapper: Wrapper,
    })

    act(() => {
      getForm().setError('heritage.options.1.name', {
        type: 'required',
        message: 'Required',
      })
    })

    expect(result.current.hasRowError(0)).toBe(false)
    expect(result.current.hasRowError(1)).toBe(true)
  })

  it('reports row validation errors for class starting equipment package paths', () => {
    type StartingEquipmentForm = {
      characterCreation: {
        startingEquipment: {
          choose: number
          options: Array<{ id: string; label: string; items: never[] }>
        }
      }
    }

    const { Wrapper, getForm } = createFormWrapper<StartingEquipmentForm>({
      characterCreation: {
        startingEquipment: {
          choose: 1,
          options: [
            { id: 'standard-equipment', label: 'Standard Equipment', items: [] },
            { id: 'starting-gold', label: '', items: [] },
          ],
        },
      },
    })

    const { result } = renderHook(
      () => useMasterDetailArray('characterCreation.startingEquipment.options', makeDefaults),
      { wrapper: Wrapper },
    )

    act(() => {
      getForm().setError('characterCreation.startingEquipment.options.1.label', {
        type: 'required',
        message: 'Required',
      })
    })

    expect(result.current.hasRowError(0)).toBe(false)
    expect(result.current.hasRowError(1)).toBe(true)
  })

  it('deep-fills missing row keys once per baseline generation without unsaved divergence', async () => {
    type Row = { name: string; mode?: string }
    const baseline: { features: Row[] } = {
      features: [{ name: 'Strike', mode: 'melee' }],
    }

    function Wrapper({ children }: { children: ReactNode }) {
      const form = useForm({ defaultValues: baseline })
      const session = useSchemaFormBaseline(form, baseline)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>{children}</FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const { result } = renderHook(
      () => ({
        array: useMasterDetailArray('features', makeDefaults),
        unsaved: useFormBodyUnsaved(),
      }),
      { wrapper: Wrapper },
    )

    await waitFor(() => {
      expect(result.current.array.fields).toHaveLength(1)
    })
    expect(result.current.unsaved).toBe(false)
  })

  it('does not resurrect an intentional clear after structural repair', async () => {
    type Row = { name: string; mode?: string }
    const baseline: { features: Row[] } = {
      features: [{ name: 'Strike', mode: 'melee' }],
    }

    const holder: { form?: UseFormReturn<{ features: Row[] }> } = {}

    function Wrapper({ children }: { children: ReactNode }) {
      const form = useForm({
        defaultValues: { features: [{ name: 'Strike' }] },
      })
      holder.form = form
      const session = useSchemaFormBaseline(form, baseline)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>{children}</FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    renderHook(() => useMasterDetailArray('features', makeDefaults), { wrapper: Wrapper })

    await waitFor(() => {
      expect(holder.form?.getValues('features.0.mode')).toBe('melee')
    })

    act(() => {
      holder.form?.setValue('features.0.mode', undefined, { shouldDirty: true })
    })

    await waitFor(() => {
      expect(holder.form?.getValues('features.0.mode')).toBeUndefined()
    })
  })

  it('stays clean after add-then-remove and reorder-then-restore', () => {
    type Row = { name: string; level?: number }
    const baseline: { features: Row[] } = {
      features: [
        { name: 'A', level: 1 },
        { name: 'B', level: 2 },
      ],
    }

    const { Wrapper, getForm } = createFormWrapper(baseline)
    const { result } = renderHook(
      () => ({
        array: useMasterDetailArray('features', makeDefaults),
        unsaved: useFormBodyUnsaved(),
      }),
      { wrapper: Wrapper },
    )

    const original = getForm().getValues('features')
    act(() => result.current.array.handleAdd())
    act(() => {
      result.current.array.removeAt(result.current.array.fields.length - 1)
    })
    expect(getForm().getValues('features')).toEqual(original)
    expect(result.current.unsaved).toBe(false)

    const firstId = result.current.array.fields[0]?.id
    act(() => result.current.array.moveDown(0))
    act(() => result.current.array.moveUp(1))
    expect(result.current.array.fields[0]?.id).toBe(firstId)
    expect(result.current.unsaved).toBe(false)
  })
})
