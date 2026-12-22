/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import type { UseFormReturn } from 'react-hook-form'
import { Form } from '@rpg/ui/form'

import {
  hasContentFormPersistBaselineResetPending,
  markContentFormPersistBaselineReset,
} from '../submit/content-form-persist-baseline-reset.lib'
import { useContentFormSubmit } from '../submit/content-form-submit'
import type { AnyContentFormDef, ContentFormCtx } from '../../registry/content-form-registry'
import { CampaignAccessFormProvider } from '../../../campaign-access/campaign-access-form-context'
import {
  useCampaignAccessParticipantUpdater,
  type CampaignAccessSaveResult,
} from '../../../campaign-access/campaign-access-form-state'
import { notifyCoordinatedContentSaveSuccess } from '@/lib/notify'
import { useContentSaveSession } from './use-content-save-session'
import { draftPublishValidationSurface } from '../../validation/content-draft-publish-validation-surface.ref'

const toastSuccess = vi.hoisted(() => vi.fn())

import type * as RpgUi from '@rpg/ui'

vi.mock('@rpg/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof RpgUi>()
  return {
    ...actual,
    toast: Object.assign(vi.fn(), {
      ...actual.toast,
      success: toastSuccess,
      error: vi.fn(),
      warning: vi.fn(),
    }),
  }
})

const schema = z.object({ name: z.string().min(1) })
const fields = [{ type: 'text' as const, name: 'name', label: 'Name', required: true }]

const coordinatedSubmitDef = {
  schema,
  createDefaultValues: { name: '' },
  nameField: (): (typeof fields)[number] => fields[0]!,
  buildFields: () => fields,
} as unknown as AnyContentFormDef

const coordinatedSubmitCtx = { campaignId: 'camp-1', mode: 'edit' } as ContentFormCtx

function AccessParticipant({
  isDirty,
  pendingAvailable,
  accessAvailabilityChanged = true,
  save,
  reset,
}: {
  isDirty: boolean
  pendingAvailable: boolean
  accessAvailabilityChanged?: boolean
  save: () => Promise<CampaignAccessSaveResult>
  reset: () => void
}) {
  useCampaignAccessParticipantUpdater({
    isDirty,
    isPending: false,
    save,
    reset,
    readPendingAvailable: () => pendingAvailable,
    readAccessAvailabilityChanged: () => accessAvailabilityChanged,
  })
  return null
}

function CoordinatedFooter({
  form,
  onSubmit,
  entityName,
}: {
  form: UseFormReturn<{ name: string }>
  onSubmit: (values: { name: string }) => Promise<void>
  entityName: string
}) {
  const actionState = useContentSaveSession({
    mode: 'edit',
    pending: false,
    form,
    onSubmit: async (values) => onSubmit(values),
    onSaved: (event) => notifyCoordinatedContentSaveSuccess(event, entityName),
  })

  return (
    <>
      {actionState.saveNotice ? (
        <span role="alert" data-testid="save-notice">
          {actionState.saveNotice}
        </span>
      ) : null}
      <button
        type="button"
        disabled={actionState.submitDisabled}
        onClick={() => void actionState.save()}
      >
        Save changes
      </button>
      <button type="button" disabled={actionState.discardDisabled} onClick={actionState.discard}>
        Discard changes
      </button>
      <span data-testid="has-unsaved">{String(actionState.hasUnsavedEdits)}</span>
    </>
  )
}

const updatedAccessResult = {
  status: 'updated' as const,
  campaignAccess: {
    available: true,
    visibilityMode: 'all_players' as const,
    participantIds: [],
    unavailableParticipantIds: [],
    effectiveAudience: 'all_players' as const,
  },
}

function CoordinatedContentFormSubmitHarness({
  onPersist,
}: {
  onPersist: (values: { name: string }, form: UseFormReturn<{ name: string }>) => Promise<void>
}) {
  function FooterBinder({ form }: { form: UseFormReturn<{ name: string }> }) {
    const contentSubmit = useContentFormSubmit<{ name: string }>({
      def: coordinatedSubmitDef,
      ctx: coordinatedSubmitCtx,
      commitValidationIntent: 'draft',
      fallbackMessage: 'Could not save.',
      persist: async (values, persistForm) => onPersist(values, persistForm),
    })

    return (
      <CoordinatedFooter
        form={form}
        entityName="Test content"
        onSubmit={async (values) => contentSubmit.onSubmit(values, form)}
      />
    )
  }

  return (
    <CampaignAccessFormProvider>
      <AccessParticipant
        isDirty={false}
        pendingAvailable
        save={vi.fn(async () => ({ status: 'skipped' as const }))}
        reset={vi.fn()}
      />
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ name: 'Original' }}
        onSubmit={() => undefined}
        footer={(form) => <FooterBinder form={form} />}
      />
    </CampaignAccessFormProvider>
  )
}

function SaveSessionHarness({
  accessDirty,
  pendingAvailable = true,
  accessAvailabilityChanged = true,
  accessSave,
  accessReset,
  onSubmit,
  entityName = 'Fireball',
}: {
  accessDirty: boolean
  pendingAvailable?: boolean
  accessAvailabilityChanged?: boolean
  accessSave: () => Promise<CampaignAccessSaveResult>
  accessReset: () => void
  onSubmit: (values: { name: string }) => Promise<void>
  entityName?: string
}) {
  return (
    <CampaignAccessFormProvider>
      <AccessParticipant
        isDirty={accessDirty}
        pendingAvailable={pendingAvailable}
        accessAvailabilityChanged={accessAvailabilityChanged}
        save={accessSave}
        reset={accessReset}
      />
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ name: 'Original' }}
        onSubmit={async (values) => onSubmit(values)}
        footer={(form) => (
          <CoordinatedFooter form={form} onSubmit={onSubmit} entityName={entityName} />
        )}
      />
    </CampaignAccessFormProvider>
  )
}

describe('content save session integration', () => {
  beforeEach(() => {
    toastSuccess.mockReset()
  })

  it('enables save when only campaign access is dirty', () => {
    const accessSave = vi.fn(async () => updatedAccessResult)
    const accessReset = vi.fn()
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        accessSave={accessSave}
        accessReset={accessReset}
        onSubmit={onSubmit}
      />,
    )

    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Discard changes' })).toBeEnabled()
  })

  it('enables save when only the body form is dirty', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => ({ status: 'skipped' as const }))
    const accessReset = vi.fn()
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={accessSave}
        accessReset={accessReset}
        onSubmit={onSubmit}
      />,
    )

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('re-surfaces draft publish validation after body save clears presentation', async () => {
    const user = userEvent.setup()
    const surface = vi.fn()
    draftPublishValidationSurface.current = surface
    const onSubmit = vi.fn(async () => {})

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })
    await waitFor(() => {
      expect(surface).toHaveBeenCalled()
    })

    draftPublishValidationSurface.current = null
  })

  it('saves access before body when both are dirty', async () => {
    const user = userEvent.setup()
    const order: string[] = []
    const accessSave = vi.fn(async () => {
      order.push('access')
      return updatedAccessResult
    })
    const accessReset = vi.fn()
    const onSubmit = vi.fn(async () => {
      order.push('body')
    })

    render(
      <SaveSessionHarness
        accessDirty
        accessSave={accessSave}
        accessReset={accessReset}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' edited')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(accessSave).toHaveBeenCalled()
    })
    expect(order[0]).toBe('access')
  })
})

describe('content save session save notices', () => {
  it('shows a notice when access saves but body validation fails', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => updatedAccessResult)
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(accessSave).toHaveBeenCalledOnce()
    })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByTestId('save-notice')).toHaveTextContent(
      'Campaign access was saved. Content changes are still unsaved. Name is required.',
    )
  })

  it('shows a notice when campaign access is blocked', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => ({
      status: 'blocked' as const,
      blockers: [{ kind: 'rule' as const, code: 'usage_limit', message: 'Blocked' }],
    }))
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('save-notice')).toHaveTextContent(
        'Review Campaign availability before saving your changes.',
      )
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows a notice when the body save fails', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {
      throw new Error('Network error')
    })

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('save-notice')).toHaveTextContent('Could not save.')
    })
  })

  it('prefixes body failure detail when access saved first', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => updatedAccessResult)
    const onSubmit = vi.fn(async () => {
      throw new Error('Network error')
    })

    render(
      <SaveSessionHarness
        accessDirty
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' edited')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('save-notice')).toHaveTextContent(
        'Campaign access was saved. Content changes are still unsaved. Could not save.',
      )
    })
  })

  it('clears the save notice when changes are discarded', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {
      throw new Error('Network error')
    })

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('save-notice')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => {
      expect(screen.queryByTestId('save-notice')).not.toBeInTheDocument()
    })
  })
})

describe('coordinated save success feedback', () => {
  beforeEach(() => {
    toastSuccess.mockReset()
  })

  it('shows one availability toast after access-only save', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => updatedAccessResult)
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        pendingAvailable
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
        entityName="Fireball"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledOnce()
    })
    expect(toastSuccess).toHaveBeenCalledWith('"Fireball" is now available in this campaign.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows one changes-saved toast after body-only save', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })
    expect(toastSuccess).toHaveBeenCalledOnce()
    expect(toastSuccess).toHaveBeenCalledWith('Changes saved.')
  })

  it('shows one changes-saved toast when access and body both save', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => updatedAccessResult)
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        pendingAvailable={false}
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
        entityName="Fireball"
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' edited')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })
    expect(accessSave).toHaveBeenCalledOnce()
    expect(toastSuccess).toHaveBeenCalledOnce()
    expect(toastSuccess).toHaveBeenCalledWith('Changes saved.')
  })

  it('does not toast when body save fails', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {
      throw new Error('Network error')
    })

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })
    expect(toastSuccess).not.toHaveBeenCalled()
  })

  it('does not toast or hang when body validation fails', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty={false}
        accessSave={vi.fn(async () => ({ status: 'skipped' as const }))}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
      />,
    )

    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(toastSuccess).not.toHaveBeenCalled()
  })

  it('clears dirty state and toasts after content form submit baseline reset', async () => {
    const user = userEvent.setup()
    const onPersist = vi.fn(
      async (_values: { name: string }, form: UseFormReturn<{ name: string }>) => {
        markContentFormPersistBaselineReset(form)
        expect(hasContentFormPersistBaselineResetPending(form)).toBe(true)
        form.reset({ name: 'Persisted' })
      },
    )

    render(<CoordinatedContentFormSubmitHarness onPersist={onPersist} />)

    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' edited')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onPersist).toHaveBeenCalledOnce()
    })
    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Persisted')
    expect(toastSuccess).toHaveBeenCalledOnce()
    expect(toastSuccess).toHaveBeenCalledWith('Changes saved.')
  })

  it('shows changes-saved toast for visibility-only access edit', async () => {
    const user = userEvent.setup()
    const accessSave = vi.fn(async () => updatedAccessResult)
    const onSubmit = vi.fn()

    render(
      <SaveSessionHarness
        accessDirty
        pendingAvailable
        accessAvailabilityChanged={false}
        accessSave={accessSave}
        accessReset={vi.fn()}
        onSubmit={onSubmit}
        entityName="Fireball"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledOnce()
    })
    expect(toastSuccess).toHaveBeenCalledWith('Changes saved.')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
