import { useEffect, useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { defineMasterDetailItemNoun } from '../../../../lib/master-detail/master-detail-item-noun'
import { masterDetailEditorIdentityWithoutAvailability } from '../../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import { MasterDetailEditorShell } from '../master-detail-editor-shell'

const itemNoun = defineMasterDetailItemNoun({ label: 'Action', singular: 'action' })

function Harness({
  formRef,
  fieldId = 'field-1',
  name = 'Dagger',
  mode = 'authored' as 'authored' | 'override',
  fallback = 'Attack',
  resetLabel,
  initialEdit,
  onAcquisitionEditApplied,
}: {
  formRef?: { current: UseFormReturn<{ actions: { name?: string }[] }> | null }
  fieldId?: string
  name?: string
  mode?: 'authored' | 'override'
  fallback?: string
  resetLabel?: string
  initialEdit?: boolean
  onAcquisitionEditApplied?: (fieldId: string) => void
}) {
  const form = useForm<{ actions: { name?: string }[] }>({
    defaultValues: { actions: [{ name }] },
  })
  useEffect(() => {
    if (formRef) formRef.current = form
  })
  return (
    <FormProvider {...form}>
      <MasterDetailEditorShell
        itemNoun={itemNoun}
        namePrefix="actions.0"
        selectedFieldId={fieldId}
        selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
          title: name || fallback,
          rowKey: fieldId,
          meta: {
            provenance: 'homebrew',
            persistence: 'persisted',
            captionContentKey: 'monster-actions',
            captionFacts: { kind: 'weapon' },
            sectionId: 'actions',
          },
          inlineTitle: {
            field: 'name',
            mode,
            fallback,
            placeholder: fallback,
            ...(initialEdit ? { initialEdit: true } : {}),
            ...(resetLabel ? { resetLabel } : {}),
          },
        })}
        onAcquisitionEditApplied={onAcquisitionEditApplied}
      />
    </FormProvider>
  )
}

describe('master detail inline title', () => {
  it('commits a typed name when the initial edit blurs', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    render(<Harness formRef={formRef} initialEdit name="" />)
    const input = await screen.findByRole('textbox', { name: 'Name' })
    await user.type(input, 'Bear')
    await user.tab()
    expect(formRef.current?.getValues('actions.0.name')).toBe('Bear')
    expect(screen.getByText('Bear')).toBeInTheDocument()
  })

  it('acknowledges acquisition once after initial edit focus', async () => {
    const onAcquisitionEditApplied = vi.fn()
    render(<Harness initialEdit onAcquisitionEditApplied={onAcquisitionEditApplied} name="" />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    })
    expect(onAcquisitionEditApplied).toHaveBeenCalledOnce()
    expect(onAcquisitionEditApplied).toHaveBeenCalledWith('field-1')
  })

  it('keeps the title row height token and the edit affordance in both modes', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const row = document.querySelector('[data-master-detail-title-row]')
    expect(row).toHaveClass('min-h-[var(--control-height-md)]')
    expect(screen.getByRole('button', { name: 'Edit name' })).toBeVisible()
    expect(row).toHaveClass('w-fit')
    expect(screen.getByText('Dagger')).toHaveClass(
      'truncate',
      'text-lg',
      'font-medium',
      'text-foreground',
    )

    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    expect(row).toHaveClass('min-h-[var(--control-height-md)]', 'w-fit')
    expect(
      document.querySelector('[data-master-detail-title-row] span.invisible'),
    ).toBeInTheDocument()
    const input = screen.getByRole('textbox', { name: 'Name' })
    expect(input).toHaveValue('Dagger')
    expect(input).toHaveClass(
      'truncate',
      'text-lg',
      'font-medium',
      'text-foreground',
      'ui-field-control',
      'min-w-80',
    )
  })

  it('commits on enter and blur, cancels on escape, and leaves an empty authored name unset', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    render(<Harness formRef={formRef} name="" fallback="Attack" />)
    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    const input = screen.getByRole('textbox', { name: 'Name' })
    expect(input).toHaveAttribute('placeholder', 'Attack')
    await user.type(input, 'Slash')
    await user.keyboard('{Enter}')
    expect(formRef.current?.getValues('actions.0.name')).toBe('Slash')
    expect(formRef.current?.getFieldState('actions.0.name').isDirty).toBe(true)
    expect(screen.getByText('Slash')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.keyboard('{Escape}')
    expect(formRef.current?.getValues('actions.0.name')).toBe('Slash')

    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.keyboard('{Enter}')
    expect(formRef.current?.getValues('actions.0.name')).toBeUndefined()
    expect(screen.getByText('Attack')).toBeInTheDocument()
    expect(formRef.current?.getFieldState('actions.0').isDirty).toBe(true)
  })

  it('leaves an empty authored name unset when the edit blurs unchanged', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    render(<Harness formRef={formRef} name="" fallback="Use Antennae" />)
    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    const input = screen.getByRole('textbox', { name: 'Name' })
    expect(input).toHaveValue('')
    expect(input).toHaveAttribute('placeholder', 'Use Antennae')
    await user.tab()
    expect(formRef.current?.getValues('actions.0')).toEqual({ name: '' })
    expect(formRef.current?.formState.isDirty).toBe(false)
    expect(screen.getByText('Use Antennae')).toBeInTheDocument()
  })

  it('restores a derived name from the overflow action', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    render(
      <Harness
        formRef={formRef}
        name="Venomous Bite"
        mode="override"
        fallback="Bite"
        resetLabel="Use default name"
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Actions for Venomous Bite' }))
    await user.click(screen.getByRole('menuitem', { name: 'Use default name' }))
    expect(formRef.current?.getValues('actions.0.name')).toBeUndefined()
    expect(screen.getByText('Bite')).toBeInTheDocument()
  })

  it('does not auto-reopen initial edit after remount once acquisition was acknowledged', async () => {
    const user = userEvent.setup()
    const onAcquisitionEditApplied = vi.fn()
    function RemountHarness() {
      const form = useForm<{ actions: { name?: string }[] }>({
        defaultValues: { actions: [{ name: '' }] },
      })
      const [mounted, setMounted] = useState(true)
      const [initialEditConsumed, setInitialEditConsumed] = useState(false)
      const handleAcquisitionEditApplied = (fieldId: string) => {
        onAcquisitionEditApplied(fieldId)
        setInitialEditConsumed(true)
      }
      if (!mounted) {
        return (
          <button type="button" onClick={() => setMounted(true)}>
            Remount harness
          </button>
        )
      }
      return (
        <FormProvider {...form}>
          <button type="button" onClick={() => setMounted(false)}>
            Unmount harness
          </button>
          <MasterDetailEditorShell
            itemNoun={itemNoun}
            namePrefix="actions.0"
            selectedFieldId="field-1"
            selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
              title: 'Unnamed Action',
              rowKey: 'field-1',
              meta: { provenance: 'homebrew', persistence: 'new' },
              inlineTitle: {
                field: 'name',
                mode: 'authored',
                fallback: 'Attack',
                placeholder: 'Attack',
                ...(!initialEditConsumed ? { initialEdit: true } : {}),
              },
            })}
            onAcquisitionEditApplied={handleAcquisitionEditApplied}
          />
        </FormProvider>
      )
    }
    render(<RemountHarness />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    })
    expect(onAcquisitionEditApplied).toHaveBeenCalledWith('field-1')

    await user.click(screen.getByRole('button', { name: 'Unmount harness' }))
    await user.click(screen.getByRole('button', { name: 'Remount harness' }))

    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit name' })).toBeInTheDocument()
  })

  it('does not auto-reopen initial edit after reselecting another row and returning', async () => {
    const user = userEvent.setup()
    function ReselectHarness() {
      const form = useForm<{ actions: { name?: string }[] }>({
        defaultValues: { actions: [{ name: '' }, { name: 'Two' }] },
      })
      const [index, setIndex] = useState(0)
      const [initialEditConsumed, setInitialEditConsumed] = useState(false)
      const onAcquisitionEditApplied = vi.fn(() => setInitialEditConsumed(true))
      return (
        <FormProvider {...form}>
          <button type="button" onClick={() => setIndex((value) => (value === 0 ? 1 : 0))}>
            Toggle row
          </button>
          <MasterDetailEditorShell
            itemNoun={itemNoun}
            namePrefix={`actions.${index}`}
            selectedFieldId={`field-${index}`}
            selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
              title: index === 0 ? 'Unnamed Action' : 'Two',
              rowKey: `field-${index}`,
              meta: { provenance: 'homebrew', persistence: 'new' },
              inlineTitle: {
                field: 'name',
                mode: 'authored',
                fallback: 'Attack',
                placeholder: 'Attack',
                ...(index === 0 && !initialEditConsumed ? { initialEdit: true } : {}),
              },
            })}
            onAcquisitionEditApplied={index === 0 ? onAcquisitionEditApplied : undefined}
          />
        </FormProvider>
      )
    }
    render(<ReselectHarness />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    })
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Toggle row' }))
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Toggle row' }))
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit name' })).toBeInTheDocument()
  })

  it('shows Unnamed Action after clearing a name without reopening edit', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    render(<Harness formRef={formRef} name="Named" fallback="Attack" />)
    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.keyboard('{Enter}')
    expect(screen.getByText('Attack')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(formRef.current?.getValues('actions.0.name')).toBeUndefined()
  })

  it('commits the open edit when the selected row changes', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<{ actions: { name?: string }[] }> | null } = {
      current: null,
    }
    function Switcher() {
      const form = useForm<{ actions: { name?: string }[] }>({
        defaultValues: { actions: [{ name: 'One' }, { name: 'Two' }] },
      })
      const [index, setIndex] = useState(0)
      useEffect(() => {
        formRef.current = form
      })
      return (
        <FormProvider {...form}>
          <button type="button" onClick={() => setIndex(1)}>
            Next row
          </button>
          <MasterDetailEditorShell
            itemNoun={itemNoun}
            namePrefix={`actions.${index}`}
            selectedFieldId={`field-${index}`}
            selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
              title: index === 0 ? 'One' : 'Two',
              rowKey: `field-${index}`,
              inlineTitle: {
                field: 'name',
                mode: 'authored',
                fallback: 'Attack',
                placeholder: 'Attack',
              },
            })}
          />
        </FormProvider>
      )
    }
    render(<Switcher />)
    await user.click(screen.getByRole('button', { name: 'Edit name' }))
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Renamed')
    await user.click(screen.getByRole('button', { name: 'Next row' }))
    expect(formRef.current?.getValues('actions.0.name')).toBe('Renamed')
    expect(screen.getByText('Two')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
  })
})
