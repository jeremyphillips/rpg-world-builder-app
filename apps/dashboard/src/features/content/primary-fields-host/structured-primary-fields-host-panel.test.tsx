import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { StructuredPrimaryFieldsHostPanel } from './structured-primary-fields-host-panel'

function FormShell({
  children,
  defaultValues,
}: {
  children: ReactNode
  defaultValues?: Record<string, unknown>
}) {
  const methods = useForm({
    defaultValues: defaultValues ?? { actions: [{ notes: '', spells: [] }] },
  })
  return <FormProvider {...methods}>{children}</FormProvider>
}

vi.mock('../monsters/components/form/spells/spell-picker-host', async () => {
  const React = await import('react')
  return {
    MonsterSpellPickerHost: ({ children, enabled }: { children: ReactNode; enabled: boolean }) => {
      const [pickerPhase, setPickerPhase] = React.useState<'idle' | 'add' | 'change'>('idle')
      return (
        <div data-testid="spell-picker-host" data-phase={pickerPhase}>
          {children}
          {enabled ? (
            <>
              <button type="button" onClick={() => setPickerPhase('add')}>
                Open spell picker add
              </button>
              <button type="button" onClick={() => setPickerPhase('change')}>
                Open spell picker change
              </button>
            </>
          ) : null}
        </div>
      )
    },
  }
})

describe('StructuredPrimaryFieldsHostPanel', () => {
  it('renders children inside the spell picker host when spellPicker is set', () => {
    render(
      <FormShell>
        <StructuredPrimaryFieldsHostPanel
          namePrefix="actions.0"
          spellPicker={{ enabled: true, catalog: undefined }}
        >
          <div data-testid="primary-form-items" />
        </StructuredPrimaryFieldsHostPanel>
      </FormShell>,
    )

    expect(screen.getByTestId('spell-picker-host')).toContainElement(
      screen.getByTestId('primary-form-items'),
    )
  })

  it('passes children through when spellPicker is omitted', () => {
    render(
      <FormShell>
        <StructuredPrimaryFieldsHostPanel namePrefix="actions.0">
          <div data-testid="primary-form-items" />
        </StructuredPrimaryFieldsHostPanel>
      </FormShell>,
    )

    expect(screen.getByTestId('primary-form-items')).toBeInTheDocument()
    expect(screen.queryByTestId('spell-picker-host')).not.toBeInTheDocument()
  })

  it('does not remount primary field nodes when an outer parent rerenders', () => {
    const mountCounts = { notes: 0 }

    function NotesField() {
      const { register } = useFormContext()
      useEffect(() => {
        mountCounts.notes += 1
      }, [])
      return <input aria-label="Notes" {...register('actions.0.notes')} />
    }

    function Parent({ revision }: { revision: number }) {
      return (
        <FormShell>
          <div data-revision={revision}>
            <StructuredPrimaryFieldsHostPanel
              namePrefix="actions.0"
              spellPicker={{ enabled: true, catalog: undefined }}
            >
              <NotesField />
            </StructuredPrimaryFieldsHostPanel>
          </div>
        </FormShell>
      )
    }

    const { rerender } = render(<Parent revision={0} />)
    const mountsAfterInitial = mountCounts.notes
    expect(mountsAfterInitial).toBeGreaterThan(0)

    const input = screen.getByLabelText('Notes')
    fireEvent.change(input, { target: { value: 'kept' } })
    input.focus()

    rerender(<Parent revision={1} />)

    expect(mountCounts.notes).toBe(mountsAfterInitial)
    expect(screen.getByLabelText('Notes')).toHaveValue('kept')
    expect(document.activeElement).toBe(screen.getByLabelText('Notes'))
  })

  it.each(['add', 'change'] as const)(
    'does not remount unrelated primary fields when spell picker opens (%s)',
    (mode) => {
      const mountCounts = { notes: 0, frequency: 0 }

      function NotesField() {
        const { register } = useFormContext()
        useEffect(() => {
          mountCounts.notes += 1
        }, [])
        return <input aria-label="Notes" {...register('actions.0.notes')} />
      }

      function FrequencyField() {
        const { register } = useFormContext()
        useEffect(() => {
          mountCounts.frequency += 1
        }, [])
        return <input aria-label="Frequency" {...register('actions.0.frequency')} />
      }

      render(
        <FormShell defaultValues={{ actions: [{ notes: '', frequency: '', spells: [] }] }}>
          <StructuredPrimaryFieldsHostPanel
            namePrefix="actions.0"
            spellPicker={{ enabled: true, catalog: undefined }}
          >
            <NotesField />
            <FrequencyField />
          </StructuredPrimaryFieldsHostPanel>
        </FormShell>,
      )

      const mountsAfterInitial = { ...mountCounts }
      expect(mountsAfterInitial.notes).toBeGreaterThan(0)
      expect(mountsAfterInitial.frequency).toBeGreaterThan(0)

      fireEvent.click(
        screen.getByRole('button', {
          name: mode === 'add' ? 'Open spell picker add' : 'Open spell picker change',
        }),
      )

      expect(mountCounts).toEqual(mountsAfterInitial)
      expect(screen.getByTestId('spell-picker-host')).toHaveAttribute('data-phase', mode)
    },
  )
})
