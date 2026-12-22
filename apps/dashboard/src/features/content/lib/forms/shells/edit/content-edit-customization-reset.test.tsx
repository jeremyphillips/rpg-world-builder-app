import { emptyOverlayChangeCounts, DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '@rpg/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import type * as ArmorClassAuthoringSessionLib from '../session/armor-class-authoring-session.lib'
import type * as ContentEditCustomizationSurfaceModule from '../../../customization/content-edit-customization-surface'
import type * as UseContentMutationsModule from '../../../list/use-content-mutations'

import { ContentEditShell } from './content-edit-shell'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => true),
}))

vi.mock('../../registry/resolve-catalog-seed-body.lib', () => ({
  resolveCatalogSeedBody: () => ({ name: 'System Alert' }),
}))

vi.mock('../layout/content-authoring-gate', () => ({
  ContentAuthoringGate: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('../session/armor-class-authoring-session', () => ({
  ArmorClassAuthoringNotice: () => null,
  ArmorClassAuthoringProvider: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('../session/armor-class-authoring-session.lib', async (importOriginal) => {
  const actual = await importOriginal<typeof ArmorClassAuthoringSessionLib>()
  return {
    ...actual,
    useArmorClassAuthoringSession: () => ({
      sensitive: false,
      live: undefined,
      snapshot: undefined,
      generation: 0,
      keptValues: null,
      saveWithoutDirty: false,
      adoptLive: vi.fn(),
      keepValues: vi.fn(),
    }),
  }
})

vi.mock('./content-edit-entity-form-dialogs', () => ({
  ContentEditEntityFormDialogs: () => null,
}))

vi.mock('./content-edit-entity-form-state', () => ({
  useContentEditEntityFormState: () => ({
    campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
    setCampaignAccess: vi.fn(),
    publishSchema: z.object({ name: z.string() }),
    deleteFlow: {
      deleteError: null,
      checkAvailabilityPending: false,
      confirmOpen: false,
      setConfirmOpen: vi.fn(),
      runDelete: vi.fn(),
    },
    publishFlow: { publishError: null, publishPending: false, runPublishMutation: vi.fn() },
    demoteFlow: { demoteError: null, demotePending: false },
    handlePublish: vi.fn(),
    handleCoordinatedSaveSuccess: vi.fn(),
    headerError: null,
    showLifecycleActions: false,
  }),
}))

vi.mock('../layout/content-form-shell-layout', async () => {
  const { FormProvider, useForm } = await import('react-hook-form')

  function CustomizationResetProbeLayout({
    defaultValues,
    formKey: _formKey,
    formHeaderPrefix,
    formAccessory,
    onSubmit,
  }: {
    defaultValues?: Record<string, unknown>
    formKey?: string
    formHeaderPrefix?: React.ReactNode
    formAccessory?: (form: ReturnType<typeof useForm>) => React.ReactNode
    onSubmit?: (values: Record<string, unknown>, form: ReturnType<typeof useForm>) => Promise<void>
  }) {
    const form = useForm({
      defaultValues,
      values: defaultValues,
    })

    return (
      <FormProvider {...form}>
        <form
          onSubmit={onSubmit ? form.handleSubmit((values) => onSubmit(values, form)) : undefined}
        >
          {formHeaderPrefix}
          <label>
            Name
            <input {...form.register('name')} />
          </label>
          <button type="submit">Save changes</button>
        </form>
        {formAccessory?.(form)}
      </FormProvider>
    )
  }

  return {
    ContentFormOptionsGate: ({
      children,
      campaignId,
    }: {
      children: (ctx: Record<string, unknown>) => React.ReactNode
      campaignId: string
    }) =>
      children({
        options: {},
        campaignId,
        mode: 'edit',
        rulesetId: 'srd-cc-5.2.1',
        armorClassRules: { mode: 'ascending', base: 10 },
      }),
    ContentFormLayout: ({
      formKey,
      ...props
    }: {
      formKey?: string
      defaultValues?: Record<string, unknown>
      formHeaderPrefix?: React.ReactNode
      formAccessory?: (form: ReturnType<typeof useForm>) => React.ReactNode
      onSubmit?: (
        values: Record<string, unknown>,
        form: ReturnType<typeof useForm>,
      ) => Promise<void>
    }) => <CustomizationResetProbeLayout key={formKey} formKey={formKey} {...props} />,
  }
})

vi.mock('@/components/layout/breadcrumb/use-breadcrumb-label', () => ({
  useSetBreadcrumbLabel: vi.fn(),
}))

vi.mock('../../../customization/content-edit-customization-surface', async (importOriginal) => {
  const actual = await importOriginal<typeof ContentEditCustomizationSurfaceModule>()
  return {
    ...actual,
    ContentEditCustomizationNotice: () => null,
    ContentEditCustomizationDrawer: ({
      onResetSuccess,
    }: {
      onResetSuccess?: (entity: Record<string, unknown>) => void
    }) => (
      <button
        type="button"
        onClick={() =>
          onResetSuccess?.({
            id: 'srd-cc-5.2.1:alert',
            name: 'System Alert',
            catalogLayer: 'system',
            status: 'published',
            campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
            customization: {
              state: 'unmodified',
              counts: emptyOverlayChangeCounts(),
              overlayVersion: null,
            },
            overlayVersion: null,
          })
        }
      >
        Simulate customization reset
      </button>
    ),
  }
})

const mutation = vi.hoisted(() => ({ mutateAsync: vi.fn() }))

beforeEach(() => {
  mutation.mutateAsync.mockReset()
})

vi.mock('../../../list/use-content-mutations', async (importOriginal) => {
  const actual = await importOriginal<typeof UseContentMutationsModule>()
  return {
    ...actual,
    useContentWriteMutation: vi.fn(() => ({ ...mutation, isPending: false })),
  }
})

describe('ContentEditShell customization reset remount', () => {
  it('reloads form defaults from the reset entity without a page refresh', async () => {
    const user = userEvent.setup()
    const campaignEntity = {
      id: 'srd-cc-5.2.1:alert',
      name: 'Campaign Alert',
      catalogLayer: 'system' as const,
      status: 'published' as const,
      campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
      customization: {
        state: 'modified' as const,
        counts: { ...emptyOverlayChangeCounts(), totalCount: 1 },
        overlayVersion: 'overlay-token-1',
      },
      overlayVersion: 'overlay-token-1',
      seedRowIdsByPath: {},
    }
    const queryKey = ['feats', 'campaign-1']
    const def = {
      routeKey: 'feats' as const,
      overlayParticipantId: 'feats' as const,
      schema: z.object({ name: z.string() }),
      nameField: () => ({ name: 'name', label: 'Name', type: 'text' as const }),
      toFormValues: (row: { name: string }) => ({ name: row.name }),
      normalizeOverlayBody: (values: Record<string, unknown>) => values,
      buildTabs: undefined,
      buildFields: () => [],
      useListQueryResult: () => ({
        isPending: false,
        isError: false,
        data: { items: [campaignEntity], overlayFailures: [] },
      }),
      queryKey: () => queryKey,
    }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={client}>
        <ContentEditShell
          def={def as never}
          campaignId="campaign-1"
          entityId={campaignEntity.id}
          isPending={false}
          isError={false}
          backHref="/feats"
          overviewHref="/feats"
        />
      </QueryClientProvider>,
    )

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Campaign Alert')

    await user.click(screen.getByRole('button', { name: 'Simulate customization reset' }))

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('System Alert')
  })
})
