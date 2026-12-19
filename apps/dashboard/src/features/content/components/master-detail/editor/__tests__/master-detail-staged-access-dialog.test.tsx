/**
 * @vitest-environment jsdom
 */
import { useRef } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'

import { openCampaignAvailabilityDialog } from '../../../../lib/campaign-access/open-campaign-availability-dialog.lib'
import { MasterDetailStagedAccessDialog } from '../internal/master-detail-staged-access-dialog.client'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
})

function ParentAccessProbe() {
  const values = useWatch({ name: 'campaignAccess' })
  return <output data-testid="parent-access">{JSON.stringify(values)}</output>
}

function StagedDialogHarness({ defaultValues }: { defaultValues: Record<string, unknown> }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const form = useForm<Record<string, unknown>>({ defaultValues })

  return (
    <FormProvider {...form}>
      <button type="button" onClick={() => openCampaignAvailabilityDialog(dialogRef.current)}>
        Open settings
      </button>
      <ParentAccessProbe />
      <MasterDetailStagedAccessDialog
        dialogRef={dialogRef}
        namePrefix="campaignAccess"
        idPrefix="staged-test"
        fieldId="row-1"
        formItems={[
          {
            type: 'switch',
            name: 'available',
            label: 'Available',
            omitImplicitDefault: true,
          },
        ]}
        rowTitle="Test row"
      />
    </FormProvider>
  )
}

const initialAccess = {
  available: false,
  visibilityMode: 'all_players',
  participantIds: [] as string[],
}

describe('MasterDetailStagedAccessDialog', () => {
  it('discards draft on Cancel without mutating the parent row', async () => {
    const user = userEvent.setup()

    render(<StagedDialogHarness defaultValues={{ campaignAccess: initialAccess }} />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const availableToggle = await screen.findByRole('switch', { name: 'Available' })
    await user.click(availableToggle)
    await waitFor(() => expect(availableToggle).toBeChecked())
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByTestId('parent-access')).toHaveTextContent(JSON.stringify(initialAccess))
  })

  it('keeps Apply disabled until the staged draft changes', async () => {
    const user = userEvent.setup()

    render(<StagedDialogHarness defaultValues={{ campaignAccess: initialAccess }} />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()

    const availableToggle = await screen.findByRole('switch', { name: 'Available' })
    expect(availableToggle).not.toBeChecked()
    await user.click(availableToggle)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled())
  })

  it('discards draft when closed with the dialog × control', async () => {
    const user = userEvent.setup()

    render(<StagedDialogHarness defaultValues={{ campaignAccess: initialAccess }} />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const availableToggle = await screen.findByRole('switch', { name: 'Available' })
    await user.click(availableToggle)
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByTestId('parent-access')).toHaveTextContent(JSON.stringify(initialAccess))
  })

  it('discards draft when dismissed by clicking outside the dialog', async () => {
    const user = userEvent.setup()

    render(<StagedDialogHarness defaultValues={{ campaignAccess: initialAccess }} />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const availableToggle = await screen.findByRole('switch', { name: 'Available' })
    await user.click(availableToggle)
    const overlay = document.querySelector('[data-state="open"].bg-overlay')
    expect(overlay).toBeTruthy()
    await user.click(overlay!)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByTestId('parent-access')).toHaveTextContent(JSON.stringify(initialAccess))
  })

  it('discards draft when the modal is dismissed with Escape', async () => {
    const user = userEvent.setup()

    render(<StagedDialogHarness defaultValues={{ campaignAccess: initialAccess }} />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const availableToggle = await screen.findByRole('switch', { name: 'Available' })
    await user.click(availableToggle)
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByTestId('parent-access')).toHaveTextContent(JSON.stringify(initialAccess))
  })
})
