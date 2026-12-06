import { render, screen, waitFor } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { Form, type FormItem } from '@rpg/ui/form'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { RESOLUTION_FIELD_LABELS } from '../../lib/form/resolution-form-labels'
import { createDefaultResolutionFormValues } from '../../lib/form/resolution-form-values'
import { ResolutionSelectionModeSelect } from './spell-resolution-selection-mode-select'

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

const schema = z.object({
  resolution: z.record(z.string(), z.unknown()).optional(),
})

const fields: FormItem[] = [
  {
    kind: 'slot',
    composition: 'control',
    name: '_resolutionSelectionModeSelect',
    heading: { label: RESOLUTION_FIELD_LABELS.selectionMode },
    required: true,
    width: 'md',
    render: () => <ResolutionSelectionModeSelect />,
  },
]

function SelectionModeHarness() {
  return (
    <Form
      schema={schema}
      fields={fields}
      defaultValues={{ resolution: createDefaultResolutionFormValues() }}
      onSubmit={vi.fn()}
    />
  )
}

describe('ResolutionSelectionModeSelect', () => {
  it('renders the selection mode field', async () => {
    render(<SelectionModeHarness />)

    await waitFor(() => {
      expect(
        screen.getByRole('combobox', { name: RESOLUTION_FIELD_LABELS.selectionMode }),
      ).toBeInTheDocument()
    })
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<SelectionModeHarness />)

    await waitFor(() => {
      expect(
        screen.getByRole('combobox', { name: RESOLUTION_FIELD_LABELS.selectionMode }),
      ).toBeInTheDocument()
    })

    await expectNoAxeViolations(container)
  })
})
