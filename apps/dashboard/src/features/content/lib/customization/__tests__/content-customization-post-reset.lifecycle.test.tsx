/**
 * @vitest-environment jsdom
 */
import { useState } from 'react'
import type { ContentCustomizationSummary } from '@rpg/contracts'
import { DEFAULT_CONTENT_CAMPAIGN_ACCESS, emptyOverlayChangeCounts } from '@rpg/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { ContentEditShell } from '../../forms/shells/edit/content-edit-shell'
import { makeContentFormCtx } from '../../fixtures/content-form-ctx'
import { featFormDef } from '../../../feats/lib/feat-form-def'
import { ContentCustomizationDrawerHost } from '../content-customization-drawer-host'
import {
  CUSTOMIZATION_CARD_REVIEW_ACTION,
  CUSTOMIZATION_POST_RESET_WARNING_ALERT,
} from '../customization-labels'
import { sampleResetBlockers } from '../components/__tests__/customization-composition-fixtures.lib'
import { useContentCustomizationSurface } from '../use-content-customization-surface'

import type * as UiModule from '@rpg/ui'
import type * as ContentEditPersistLib from '../../forms/shells/edit/content-edit-persist.lib'
import type * as ArmorClassAuthoringSessionLib from '../../forms/shells/session/armor-class-authoring-session.lib'
import type * as CustomizationClientModule from '../customization-client'
import type * as UseContentCustomizationModule from '../use-content-customization'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => true),
}))

const deleteContentOverlayMock = vi.hoisted(() => vi.fn())

const customizationQuery = vi.hoisted(() => ({
  data: {
    status: 'resolved' as const,
    changeSet: { entries: [], diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] } },
  },
  isPending: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
}))

vi.mock('@rpg/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof UiModule>()
  return {
    ...actual,
    toast: {
      ...actual.toast,
      success: vi.fn(),
      error: vi.fn(),
    },
  }
})

vi.mock('../customization-client', async (importOriginal) => {
  const actual = await importOriginal<typeof CustomizationClientModule>()
  return {
    ...actual,
    getContentCustomization: vi.fn(),
    getContentResetAvailability: vi.fn(),
    deleteContentOverlay: (...args: unknown[]) => deleteContentOverlayMock(...args),
  }
})

vi.mock('../use-content-customization', async (importOriginal) => {
  const actual = await importOriginal<typeof UseContentCustomizationModule>()
  return {
    ...actual,
    useContentCustomization: () => customizationQuery,
    useContentResetAvailability: () => ({
      data: { blocked: false, blockers: [] },
      isPending: false,
      isError: false,
    }),
  }
})

const prepareWriteMock = vi.hoisted(() => vi.fn())
const writeMutation = vi.hoisted(() => ({ mutateAsync: vi.fn() }))

vi.mock('../../forms/shells/submit/pipeline/prepare-serialized-content-form-write.lib', () => ({
  prepareSerializedContentFormWrite: (input: unknown) => prepareWriteMock(input),
}))

vi.mock('../../forms/shells/edit/content-edit-persist.lib', async (importOriginal) => {
  const actual = await importOriginal<typeof ContentEditPersistLib>()
  return {
    ...actual,
    persistContentEditUpdate: vi.fn(async () => undefined),
  }
})

vi.mock('../../registry/resolve-catalog-seed-body.lib', () => ({
  resolveCatalogSeedBody: () => ({ name: 'System Alert' }),
}))

vi.mock('../../forms/shells/layout/content-authoring-gate', () => ({
  ContentAuthoringGate: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('../../forms/shells/session/armor-class-authoring-session', () => ({
  ArmorClassAuthoringNotice: () => null,
  ArmorClassAuthoringProvider: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('../../forms/shells/session/armor-class-authoring-session.lib', async (importOriginal) => {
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

vi.mock('../../forms/shells/edit/content-edit-entity-form-dialogs', () => ({
  ContentEditEntityFormDialogs: () => null,
}))

vi.mock('../../forms/shells/edit/content-edit-entity-form-state', () => ({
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

vi.mock('../../forms/shells/layout/content-form-shell-layout', async () => {
  const { FormProvider, useForm } = await import('react-hook-form')

  function KeyedEditFormProbe({
    defaultValues,
    formKey,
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
        <output data-testid="content-edit-form-key">{formKey ?? 'none'}</output>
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

  function CustomizationResetProbeLayout({
    defaultValues,
    formKey,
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
    return (
      <KeyedEditFormProbe
        key={formKey}
        defaultValues={defaultValues}
        formKey={formKey}
        formHeaderPrefix={formHeaderPrefix}
        formAccessory={formAccessory}
        onSubmit={onSubmit}
      />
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
    }) => <CustomizationResetProbeLayout formKey={formKey} {...props} />,
  }
})

vi.mock('@/components/layout/breadcrumb/use-breadcrumb-label', () => ({
  useSetBreadcrumbLabel: vi.fn(),
}))

vi.mock('../../../list/use-content-mutations', () => ({
  useContentWriteMutation: () => ({
    mutateAsync: writeMutation.mutateAsync,
    isPending: false,
  }),
}))

const modifiedSummary: ContentCustomizationSummary = {
  state: 'modified',
  storedPatch: 'present',
  hasDiagnostics: false,
  counts: { ...emptyOverlayChangeCounts(), changedValueCount: 1, totalCount: 1 },
  overlayVersion: 'overlay-token',
}

const unmodifiedSummary: ContentCustomizationSummary = {
  state: 'unmodified',
  storedPatch: 'none',
  hasDiagnostics: false,
  counts: emptyOverlayChangeCounts(),
  overlayVersion: null,
}

const postResetEntity = {
  id: 'srd-cc-5.2.1:alert',
  name: 'System Alert',
  catalogLayer: 'system' as const,
  status: 'published' as const,
  campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS,
  customization: unmodifiedSummary,
  overlayVersion: null as string | null,
  seedRowIdsByPath: {} as Record<string, readonly string[]>,
}

const modifiedCampaignEntity = {
  ...postResetEntity,
  name: 'Campaign Alert',
  customization: modifiedSummary,
  overlayVersion: 'overlay-token-1',
}

const shellEditDef = {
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
    data: { items: [modifiedCampaignEntity], overlayFailures: [] },
  }),
  queryKey: () => ['feats', 'campaign-1'],
}

function surfaceInput(summary: ContentCustomizationSummary, onResetSuccess = vi.fn()) {
  return {
    def: featFormDef,
    campaignId: 'campaign-1',
    entity: { id: 'feat-1', name: 'Sample feat' },
    summary,
    overlayVersion: 'overlay-token' as string | null,
    ctx: makeContentFormCtx(),
    drawerOpen: true,
    onDrawerClose: vi.fn(),
    onResetSuccess,
  }
}

describe('P2 post-reset customization lifecycle', () => {
  beforeEach(() => {
    deleteContentOverlayMock.mockReset()
    prepareWriteMock.mockReset()
    prepareWriteMock.mockReturnValue({ payload: { name: 'System Alert' }, provenance: {} })
    writeMutation.mutateAsync.mockReset()
    writeMutation.mutateAsync.mockResolvedValue(postResetEntity)
  })

  it('calls onResetSuccess, keeps the surface mounted, and enters post-reset warning when references remain', async () => {
    const onResetSuccess = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    const { result, rerender } = renderHook(
      ({ summary }) => useContentCustomizationSurface(surfaceInput(summary, onResetSuccess)),
      {
        initialProps: { summary: modifiedSummary },
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
      },
    )

    expect(result.current.showSurface).toBe(true)

    deleteContentOverlayMock.mockResolvedValue({
      ok: true,
      entity: { id: 'feat-1', name: 'Sample feat' },
      postResetReferences: sampleResetBlockers.slice(0, 1),
    })

    await act(async () => {
      result.current.onResetConfirm()
    })

    await waitFor(() => {
      expect(onResetSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'feat-1', name: 'Sample feat' }),
      )
    })
    expect(result.current.postResetBlockers).toHaveLength(1)

    rerender({ summary: unmodifiedSummary })

    expect(result.current.showSurface).toBe(true)
  })

  it('renders the warning until the drawer closes after cache replace', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    function PostResetDrawerHarness() {
      const [open, setOpen] = useState(true)
      const [summary, setSummary] = useState(modifiedSummary)

      return (
        <ContentCustomizationDrawerHost
          def={featFormDef}
          campaignId="campaign-1"
          entity={{ id: 'feat-1', name: 'Sample feat' }}
          summary={summary}
          overlayVersion="overlay-token"
          ctx={makeContentFormCtx()}
          open={open}
          onOpenChange={setOpen}
          onResetSuccess={() => setSummary(unmodifiedSummary)}
        />
      )
    }

    const shell = (
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <PostResetDrawerHarness />
        </MemoryRouter>
      </QueryClientProvider>
    )

    deleteContentOverlayMock.mockResolvedValue({
      ok: true,
      entity: { id: 'feat-1', name: 'Sample feat' },
      postResetReferences: sampleResetBlockers.slice(0, 1),
    })

    render(shell)

    const drawer = await screen.findByRole('dialog')
    await user.click(within(drawer).getByRole('button', { name: 'Reset to system defaults' }))
    const resetDialog = screen.getByRole('alertdialog')
    await user.click(
      within(resetDialog).getByRole('button', { name: /^Reset to system defaults$/ }),
    )

    await waitFor(() => {
      expect(screen.getByText(CUSTOMIZATION_POST_RESET_WARNING_ALERT)).toBeInTheDocument()
    })
    expect(
      screen.queryByRole('button', { name: 'Reset to system defaults' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Close' })[0]!)

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('remounts the edit form, recomputes overlay baseline, and keeps the post-reset warning open', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    deleteContentOverlayMock.mockResolvedValue({
      ok: true,
      entity: postResetEntity,
      postResetReferences: sampleResetBlockers.slice(0, 1),
    })

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ContentEditShell
            def={shellEditDef as never}
            campaignId="campaign-1"
            entityId={postResetEntity.id}
            isPending={false}
            isError={false}
            backHref="/feats"
            overviewHref="/feats"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const initialFormKey = screen.getByTestId('content-edit-form-key').textContent
    expect(initialFormKey).toContain(':overlay-token:0')
    expect(screen.getByRole('textbox', { name: 'Name', hidden: true })).toHaveValue(
      'Campaign Alert',
    )

    await user.click(screen.getByRole('button', { name: CUSTOMIZATION_CARD_REVIEW_ACTION }))
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
    const changesDrawer = screen.getByRole('dialog')
    await user.click(
      within(changesDrawer).getByRole('button', { name: 'Reset to system defaults' }),
    )
    const resetDialog = screen.getByRole('alertdialog')
    await user.click(
      within(resetDialog).getByRole('button', { name: /^Reset to system defaults$/ }),
    )
    await waitFor(() => {
      expect(deleteContentOverlayMock).toHaveBeenCalled()
    })

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name', hidden: true })).toHaveValue(
        'System Alert',
      )
    })

    await waitFor(() => {
      const drawer = screen.getByRole('dialog')
      expect(within(drawer).getByText(CUSTOMIZATION_POST_RESET_WARNING_ALERT)).toBeInTheDocument()
    })
    const remountedFormKey = screen.getByTestId('content-edit-form-key').textContent
    expect(remountedFormKey).not.toBe(initialFormKey)
    expect(remountedFormKey).toContain(':none:1')
    expect(
      screen.queryByRole('button', { name: 'Reset to system defaults' }),
    ).not.toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save changes', hidden: true }))
    })

    await waitFor(() => {
      expect(prepareWriteMock).toHaveBeenCalled()
    })
    const lastPrepareInput = prepareWriteMock.mock.calls.at(-1)?.[0] as {
      serializeOptions?: { overlayBaseline?: Record<string, unknown> }
    }
    expect(lastPrepareInput.serializeOptions?.overlayBaseline).toEqual({ name: 'System Alert' })

    expect(
      within(screen.getByRole('dialog')).getByText(CUSTOMIZATION_POST_RESET_WARNING_ALERT),
    ).toBeInTheDocument()
  })
})
