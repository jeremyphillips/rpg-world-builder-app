/**
 * @vitest-environment jsdom
 */
import { useRef } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildBodyCampaignAccessStagedFieldItems } from '../../../../lib/campaign-access/body-campaign-access-form-fields'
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

function StagedDialogHarness({
  defaultValues,
  namePrefix = 'campaignAccess',
  formItems,
}: {
  defaultValues: Record<string, unknown>
  namePrefix?: string
  formItems?: Parameters<typeof MasterDetailStagedAccessDialog>[0]['formItems']
}) {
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
        namePrefix={namePrefix}
        idPrefix="staged-test"
        fieldId="row-1"
        formItems={
          formItems ?? [
            {
              type: 'switch',
              name: 'available',
              label: 'Available',
              omitImplicitDefault: true,
            },
          ]
        }
        rowTitle="Test row"
      />
    </FormProvider>
  )
}

function ParentRowsProbe({ path }: { path: string }) {
  const values = useWatch({ name: path })
  return <output data-testid={`parent-${path}`}>{JSON.stringify(values)}</output>
}

function MultiRowStagedHarness() {
  const dialogRef = useRef<HTMLDivElement>(null)
  const rowOneAccess = {
    available: false,
    visibilityMode: 'all_players' as const,
    participantIds: [] as string[],
  }
  const rowTwoAccess = {
    available: true,
    visibilityMode: 'specific_players' as const,
    participantIds: ['pc-2'],
  }
  const form = useForm({
    defaultValues: {
      traits: [{ campaignAccess: rowOneAccess }, { campaignAccess: rowTwoAccess }],
    },
  })

  return (
    <FormProvider {...form}>
      <button type="button" onClick={() => openCampaignAvailabilityDialog(dialogRef.current)}>
        Open settings
      </button>
      <ParentRowsProbe path="traits.0.campaignAccess" />
      <ParentRowsProbe path="traits.1.campaignAccess" />
      <MasterDetailStagedAccessDialog
        dialogRef={dialogRef}
        namePrefix="traits.0.campaignAccess"
        idPrefix="staged-test"
        fieldId="row-1"
        formItems={buildBodyCampaignAccessStagedFieldItems({
          targetType: 'species',
          groupId: 'md-campaign-access-row-one',
          parentAccess: {
            available: true,
            visibilityMode: 'all_players',
            participantIds: [],
            unavailableParticipantIds: [],
            effectiveAudience: 'all_players',
          },
          participantOptions: [
            { value: 'pc-1', label: 'PC One' },
            { value: 'pc-2', label: 'PC Two' },
          ],
        })}
        rowTitle="Row one"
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

  it('keeps Apply disabled while the staged draft is invalid', async () => {
    const user = userEvent.setup()

    function ConfigureHarness() {
      const dialogRef = useRef<HTMLDivElement>(null)
      const enableIntentRef = useRef(false)
      const form = useForm({
        defaultValues: {
          campaignAccess: {
            available: false,
            visibilityMode: 'specific_players',
            participantIds: [] as string[],
          },
        },
      })

      return (
        <FormProvider {...form}>
          <button
            type="button"
            onClick={() => {
              enableIntentRef.current = true
              openCampaignAvailabilityDialog(dialogRef.current)
            }}
          >
            Open settings
          </button>
          <MasterDetailStagedAccessDialog
            dialogRef={dialogRef}
            namePrefix="campaignAccess"
            idPrefix="staged-test"
            fieldId="row-1"
            enableIntentRef={enableIntentRef}
            formItems={buildBodyCampaignAccessStagedFieldItems({
              targetType: 'species',
              groupId: 'md-campaign-access-configure',
              parentAccess: {
                available: true,
                visibilityMode: 'all_players',
                participantIds: [],
                unavailableParticipantIds: [],
                effectiveAudience: 'all_players',
              },
              participantOptions: [{ value: 'pc-1', label: 'PC One' }],
            })}
            rowTitle="Restricted row"
          />
        </FormProvider>
      )
    }

    render(<ConfigureHarness />)
    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()

    await user.click(screen.getByRole('combobox', { name: 'Selected players' }))
    await user.click(await screen.findByRole('option', { name: 'PC One' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled())
  })

  it('commits Apply only to the targeted row prefix in the parent draft', async () => {
    const user = userEvent.setup()
    const rowTwoSnapshot = {
      available: true,
      visibilityMode: 'specific_players',
      participantIds: ['pc-2'],
    }

    render(<MultiRowStagedHarness />)

    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const availableToggle = await screen.findByRole('switch', { name: /Available/i })
    await user.click(availableToggle)
    await waitFor(() => expect(availableToggle).toBeChecked())
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByTestId('parent-traits.0.campaignAccess')).toHaveTextContent(
      JSON.stringify({
        available: true,
        visibilityMode: 'all_players',
        participantIds: [],
      }),
    )
    expect(screen.getByTestId('parent-traits.1.campaignAccess')).toHaveTextContent(
      JSON.stringify(rowTwoSnapshot),
    )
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
