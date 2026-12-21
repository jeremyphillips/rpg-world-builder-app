/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { TestFormShell } from '@/test/form-shell'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../../species/lib/species-trait-form-labels'
import { buildMasterDetailAvailabilityPresentation } from '../../../../lib/master-detail/collection-availability/master-detail-availability.types'
import { MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import type { MasterDetailEditorIdentity } from '../../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import { MasterDetailEditorShell } from '../master-detail-editor-shell'

function renderShell(identity: MasterDetailEditorIdentity) {
  return render(
    <TestFormShell defaultValues={{ traits: [{ available: false }] }}>
      <MasterDetailEditorShell
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={identity}
      />
    </TestFormShell>,
  )
}

describe('MasterDetailEditorShell availability menu', () => {
  it('renders the shared boolean toggle in the overflow menu', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    const presentation = buildMasterDetailAvailabilityPresentation('field-a', false)

    renderShell({
      title: 'Shortsword',
      deletable: false,
      availabilityCapability: {
        kind: 'boolean',
        presentation,
        checked: false,
        onCheckedChange,
      },
    })

    await user.click(screen.getByRole('button', { name: /Actions for Shortsword/i }))
    const toggle = screen.getByRole('switch', { name: 'Available in campaign' })
    await user.click(toggle)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('offers Make available for excluded boolean rows', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    const presentation = buildMasterDetailAvailabilityPresentation('field-a', false)

    renderShell({
      title: 'Shortsword',
      deletable: true,
      availabilityCapability: {
        kind: 'boolean',
        presentation,
        checked: false,
        onCheckedChange,
        recovery: {
          kind: 'make-available',
          label: 'Make available',
          onActivate: () => onCheckedChange(true),
        },
      },
    })

    await user.click(screen.getByRole('button', { name: 'Make available' }))
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('does not render availability controls for unsupported rows', () => {
    renderShell({
      title: 'Structural row',
      deletable: false,
      availabilityCapability: MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
    })

    expect(
      screen.queryByRole('button', { name: /Actions for Structural row/i }),
    ).not.toBeInTheDocument()
  })
})
