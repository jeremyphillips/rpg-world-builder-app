/**
 * @vitest-environment jsdom
 */
import { useContext, useState, type MutableRefObject, type ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link } from 'react-router-dom'
import { type DefaultValues, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import {
  Form,
  TabbedForm,
  useFormBodyUnsaved,
  type FormItem,
  type TabbedFormTab,
} from '@rpg/ui/form'

import { FormUnsavedChangesGuard } from './form-unsaved-changes-guard'
import { useSubclassUnsavedEditsBlocking } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'
import { composeFormLeaveDirty } from './form-leave-dirty'
import { renderWithDataRouter } from './test-router'
import { useContentSaveSession } from '@/features/content/lib/forms/shells/session/use-content-save-session'
import { CampaignAccessFormProvider } from '@/features/content/lib/campaign-access/campaign-access-form-context'
import {
  useCampaignAccessForm,
  useCampaignAccessParticipantUpdater,
  type CampaignAccessSaveResult,
} from '@/features/content/lib/campaign-access/campaign-access-form-state'
import { useMasterDetailArray } from '@/features/content/lib/master-detail/field-array/use-master-detail-array'
import { SubclassUnsavedEditsProvider } from '@/features/content/classes/hooks/subclass-unsaved-edits-context'
import { SubclassUnsavedEditsContext } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'
import { useUnsavedChangesConfirm } from './use-unsaved-changes-confirm'

const scalarSchema = z.object({
  title: z.string(),
  meta: z.object({ note: z.string() }).optional(),
})

const masterDetailSchema = scalarSchema.extend({
  features: z.array(z.object({ name: z.string(), level: z.number().optional() })),
})

const syncSchema = scalarSchema.extend({
  driver: z.boolean().optional(),
  derived: z.string().optional(),
})

const tabbedSchema = syncSchema

type ScalarValues = z.infer<typeof scalarSchema>
type MasterDetailValues = z.infer<typeof masterDetailSchema>
type SyncValues = z.infer<typeof syncSchema>
type TabbedValues = z.infer<typeof tabbedSchema>

const baseFields: FormItem[] = [{ type: 'text', name: 'title', label: 'Title' }]

const masterDetailHarnessFields: FormItem[] = [
  ...baseFields,
  {
    kind: 'array',
    name: 'features',
    heading: { label: 'Features' },
    item: {
      variant: 'compact',
      headerVisibility: 'hidden',
    },
    fields: [
      { type: 'text', name: 'name', label: 'Feature name' },
      { type: 'text', name: 'level', label: 'Level' },
    ],
    addAction: { label: 'Register feature row' },
  },
]

function dispatchWindowBeforeUnload() {
  const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent
  const preventDefault = vi.spyOn(event, 'preventDefault')
  window.dispatchEvent(event)
  return { preventDefault }
}

function LeaveDirtyProbe() {
  const bodyDirty = useFormBodyUnsaved()
  return <output data-body-dirty={String(bodyDirty)} />
}

function AccessParticipant({
  isDirty,
  save = async (): Promise<CampaignAccessSaveResult> => ({ status: 'skipped' }),
  reset = () => undefined,
}: {
  isDirty: boolean
  save?: () => Promise<CampaignAccessSaveResult>
  reset?: () => void
}) {
  useCampaignAccessParticipantUpdater({
    isDirty,
    isPending: false,
    save,
    reset,
    readPendingAvailable: () => true,
    readAccessAvailabilityChanged: () => true,
  })
  return null
}

function ToggleableAccessParticipant() {
  const [isDirty, setIsDirty] = useState(false)
  useCampaignAccessParticipantUpdater({
    isDirty,
    isPending: false,
    save: async () => ({ status: 'skipped' }),
    reset: () => setIsDirty(false),
    readPendingAvailable: () => true,
    readAccessAvailabilityChanged: () => true,
  })
  return (
    <>
      <button type="button" onClick={() => setIsDirty(true)}>
        Mark access dirty
      </button>
      <button type="button" onClick={() => setIsDirty(false)}>
        Clear access dirty
      </button>
    </>
  )
}

function ComposedLeaveGuard() {
  const bodyDirty = useFormBodyUnsaved()
  const campaignAccess = useCampaignAccessForm()
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  const isDirty = composeFormLeaveDirty({
    bodyDirty,
    campaignAccessDirty: campaignAccess.isDirty,
    subclassEdits,
  })
  const discardGuard = useUnsavedChangesConfirm({ isDirty })

  return (
    <>
      {discardGuard.dialog}
      <FormUnsavedChangesGuard discardGuard={discardGuard} renderDialog={false} />
    </>
  )
}

function MutationHarnessButtons({ form }: { form: UseFormReturn<ScalarValues> }) {
  return (
    <>
      <button
        type="button"
        onClick={() => form.setValue('title', 'Baseline', { shouldDirty: false })}
      >
        Republish title
      </button>
      <button
        type="button"
        onClick={() => form.setValue('title', 'User write', { shouldDirty: true })}
      >
        Programmatic title write
      </button>
      <button
        type="button"
        onClick={() => form.setValue('meta', { note: 'changed' }, { shouldDirty: true })}
      >
        Programmatic nested write
      </button>
    </>
  )
}

function EditSessionChrome<TFieldValues extends FieldValues>({
  form,
  onSubmit,
  formRef,
  children,
}: {
  form: UseFormReturn<TFieldValues>
  onSubmit: (values: TFieldValues) => Promise<void>
  formRef?: MutableRefObject<UseFormReturn<TFieldValues> | null>
  children?: React.ReactNode
}) {
  if (formRef) {
    formRef.current = form
  }
  const actionState = useContentSaveSession({
    mode: 'edit',
    pending: false,
    form,
    onSubmit: async (values) => onSubmit(values),
  })
  const bodyDirty = useFormBodyUnsaved()
  const campaignAccess = useCampaignAccessForm()
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  const composed = composeFormLeaveDirty({
    bodyDirty,
    campaignAccessDirty: campaignAccess.isDirty,
    subclassEdits,
  })

  return (
    <>
      <LeaveDirtyProbe />
      <span data-testid="has-unsaved">{String(actionState.hasUnsavedEdits)}</span>
      <span data-testid="composed-dirty">{String(composed)}</span>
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
      <MutationHarnessButtons form={form} />
      {children}
      <ComposedLeaveGuard />
      <Link to="/away">Leave route</Link>
    </>
  )
}

function MasterDetailControls() {
  const array = useMasterDetailArray('features', () => ({ name: '', level: 1 }))
  return (
    <div>
      <button type="button" onClick={() => array.handleAdd()}>
        Add feature
      </button>
      <button type="button" onClick={() => array.moveDown(0)} disabled={array.fields.length < 2}>
        Move first down
      </button>
      <button type="button" onClick={() => array.moveUp(1)} disabled={array.fields.length < 2}>
        Move second up
      </button>
      <button
        type="button"
        onClick={() => {
          if (array.fields.length > 0) array.removeAt(array.fields.length - 1)
        }}
      >
        Remove last feature
      </button>
    </div>
  )
}

function buildHarness<TFieldValues extends FieldValues>(
  schema: z.ZodType<TFieldValues>,
  defaultValues: DefaultValues<TFieldValues>,
  options?: {
    onSubmit?: (values: TFieldValues) => Promise<void>
    accessDirty?: boolean
    toggleableAccess?: boolean
    valueSyncs?: Parameters<typeof Form>[0]['valueSyncs']
    fields?: FormItem[]
    includeMasterDetail?: boolean
    formRef?: MutableRefObject<UseFormReturn<TFieldValues> | null>
  },
) {
  const onSubmit = options?.onSubmit ?? vi.fn(async () => undefined)

  return (
    <CampaignAccessFormProvider>
      {options?.toggleableAccess ? (
        <ToggleableAccessParticipant />
      ) : (
        <AccessParticipant isDirty={options?.accessDirty ?? false} />
      )}
      <Form
        schema={schema}
        fields={
          options?.includeMasterDetail ? masterDetailHarnessFields : (options?.fields ?? baseFields)
        }
        defaultValues={defaultValues}
        valueSyncs={options?.valueSyncs}
        onSubmit={() => undefined}
        footer={(form) => (
          <EditSessionChrome form={form} onSubmit={onSubmit} formRef={options?.formRef}>
            {options?.includeMasterDetail ? <MasterDetailControls /> : null}
          </EditSessionChrome>
        )}
      />
    </CampaignAccessFormProvider>
  )
}

function renderAcceptanceRoute(element: ReactElement) {
  return renderWithDataRouter(
    [
      { path: '/form', element },
      { path: '/away', element: <div>Away page</div> },
    ],
    { initialEntries: ['/form'] },
  )
}

function bodyDirtyProbe() {
  return document.querySelector('[data-body-dirty]')
}

async function expectCleanSignals() {
  await waitFor(() => {
    const unsaved = screen.queryByTestId('has-unsaved')
    const composed = screen.queryByTestId('composed-dirty')
    const body = bodyDirtyProbe()
    if (unsaved) expect(unsaved).toHaveTextContent('false')
    if (composed) expect(composed).toHaveTextContent('false')
    if (body) expect(body).toHaveAttribute('data-body-dirty', 'false')
    const save = screen.queryByRole('button', { name: 'Save changes' })
    if (save) expect(save).toBeDisabled()
  })
  const { preventDefault } = dispatchWindowBeforeUnload()
  expect(preventDefault).not.toHaveBeenCalled()
}

async function expectDirtySignals() {
  await waitFor(() => {
    const unsaved = screen.queryByTestId('has-unsaved')
    const composed = screen.queryByTestId('composed-dirty')
    const body = bodyDirtyProbe()
    if (unsaved) expect(unsaved).toHaveTextContent('true')
    if (composed) expect(composed).toHaveTextContent('true')
    if (body) expect(body).toHaveAttribute('data-body-dirty', 'true')
    const save = screen.queryByRole('button', { name: 'Save changes' })
    if (save) expect(save).toBeEnabled()
  })
  const { preventDefault } = dispatchWindowBeforeUnload()
  expect(preventDefault).toHaveBeenCalled()
}

/** Nested editor or composed leave dirtiness while the parent body still matches baseline. */
async function expectComposedDirtySignals({
  saveSessionDirty = true,
}: {
  saveSessionDirty?: boolean
} = {}) {
  await waitFor(() => {
    expect(screen.getByTestId('composed-dirty')).toHaveTextContent('true')
    expect(bodyDirtyProbe()).toHaveAttribute('data-body-dirty', 'false')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent(String(saveSessionDirty))
    const save = screen.getByRole('button', { name: 'Save changes' })
    if (saveSessionDirty) {
      expect(save).toBeEnabled()
    } else {
      expect(save).toBeDisabled()
    }
  })
  const { preventDefault } = dispatchWindowBeforeUnload()
  expect(preventDefault).toHaveBeenCalled()
}

async function leaveAndExpectAwayWithoutPrompt(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('link', { name: 'Leave route' }))
  expect(await screen.findByText('Away page')).toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
}

const scalarBaseline: DefaultValues<ScalarValues> = {
  title: 'Baseline',
  meta: { note: 'nested' },
}

const masterDetailBaseline: DefaultValues<MasterDetailValues> = {
  title: 'Baseline',
  features: [
    { name: 'A', level: 1 },
    { name: 'B', level: 2 },
  ],
}

const syncBaseline: DefaultValues<SyncValues> = {
  title: 'Baseline',
  driver: false,
  derived: 'idle',
}

describe('form dirty leave acceptance matrix', () => {
  it('edit and restore scalar, nested, and array values agree across footer, guard, and beforeunload', async () => {
    const user = userEvent.setup()
    renderAcceptanceRoute(buildHarness(scalarSchema, { title: 'Baseline' }, { fields: baseFields }))

    await expectCleanSignals()

    await user.clear(screen.getByRole('textbox', { name: 'Title' }))
    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Edited')
    await expectDirtySignals()

    await user.clear(screen.getByRole('textbox', { name: 'Title' }))
    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Baseline')
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Republish title' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Programmatic title write' }))
    await expectDirtySignals()
    await user.click(screen.getByRole('button', { name: 'Programmatic nested write' }))
    await expectDirtySignals()
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await expectCleanSignals()
  })

  it('master-detail add/remove and reorder round-trips align footer, session, guard, and beforeunload', async () => {
    const user = userEvent.setup()
    renderAcceptanceRoute(
      buildHarness(masterDetailSchema, masterDetailBaseline, { includeMasterDetail: true }),
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Move first down' })).toBeEnabled()
    })
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Add feature' }))
    await expectDirtySignals()
    await user.click(screen.getByRole('link', { name: 'Leave route' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Remove last feature' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Move first down' }))
    await expectDirtySignals()
    await user.click(screen.getByRole('link', { name: 'Leave route' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Move second up' }))
    await expectCleanSignals()
    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('tab switches and conditional remounts do not diverge; edits after remount do', async () => {
    const user = userEvent.setup()
    const tabs: TabbedFormTab[] = [
      {
        id: 'main',
        label: 'Main',
        fields: [{ type: 'text', name: 'title', label: 'Title' }],
      },
      {
        id: 'extra',
        label: 'Extra',
        fields: [
          {
            type: 'switch',
            name: 'driver',
            label: 'Show detail',
          },
          {
            type: 'text',
            name: 'derived',
            label: 'Detail',
            visibility: {
              dependsOn: ['driver'],
              visibleWhen: (values: TabbedValues) => values.driver === true,
            },
          },
        ],
      },
    ]

    function TabbedHarness() {
      return (
        <TabbedForm
          schema={tabbedSchema}
          tabs={tabs}
          defaultValues={syncBaseline}
          onSubmit={() => undefined}
          footer={() => (
            <>
              <LeaveDirtyProbe />
              <FormUnsavedChangesGuard />
              <Link to="/away">Leave route</Link>
            </>
          )}
        />
      )
    }

    renderAcceptanceRoute(<TabbedHarness />)
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Extra' }))
    await user.click(screen.getByRole('button', { name: 'Main' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Extra' }))
    await user.click(screen.getByRole('switch', { name: 'Show detail' }))
    await user.click(screen.getByRole('switch', { name: 'Show detail' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('switch', { name: 'Show detail' }))
    await user.type(screen.getByRole('textbox', { name: 'Detail' }), 'x')
    await expectDirtySignals()
  })

  it('user setValue diverges; republish and idempotent sync do not; driver sync diverges', async () => {
    const user = userEvent.setup()
    const syncFields: FormItem[] = [
      { type: 'switch', name: 'driver', label: 'Driver' },
      { type: 'text', name: 'derived', label: 'Derived' },
    ]
    const valueSyncs = [
      {
        dependsOn: ['driver'],
        apply: (values: SyncValues, changedKeys: string[]) => {
          if (!changedKeys.includes('driver')) return undefined
          return { derived: values.driver ? 'on' : 'idle' }
        },
      },
    ]

    renderAcceptanceRoute(
      buildHarness(syncSchema, syncBaseline, {
        fields: [{ type: 'text', name: 'title', label: 'Title' }, ...syncFields],
        valueSyncs,
      }),
    )

    await expectCleanSignals()
    await user.click(screen.getByRole('button', { name: 'Republish title' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Programmatic title write' }))
    await expectDirtySignals()

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await expectCleanSignals()

    await user.click(screen.getByRole('switch', { name: 'Driver' }))
    await expectDirtySignals()
    await user.click(screen.getByRole('switch', { name: 'Driver' }))
    await expectCleanSignals()
  })

  it('successful save clears divergence; failed save preserves it; discard restores baseline', async () => {
    const user = userEvent.setup()
    const formRef: MutableRefObject<UseFormReturn<ScalarValues> | null> = { current: null }
    const onSubmit = vi.fn(async (values: ScalarValues) => {
      formRef.current?.reset({ ...values, title: 'Saved' })
    })
    const failSubmit = vi.fn(async () => {
      throw new Error('save failed')
    })

    const successView = renderAcceptanceRoute(
      buildHarness(
        scalarSchema,
        { title: 'Baseline' },
        {
          onSubmit,
          formRef,
          fields: baseFields,
        },
      ),
    )

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument()
    })

    const title = screen.getByRole('textbox', { name: 'Title' })
    await user.clear(title)
    await user.type(title, 'Edited')
    await expectDirtySignals()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    await expectCleanSignals()
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Saved')

    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'x')
    await expectDirtySignals()

    successView.unmount()

    renderAcceptanceRoute(
      buildHarness(
        scalarSchema,
        { title: 'Baseline' },
        { onSubmit: failSubmit, fields: baseFields },
      ),
    )
    const failTitle = await screen.findByRole('textbox', { name: 'Title' })
    await user.type(failTitle, 'broken')
    await expectDirtySignals()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(failSubmit).toHaveBeenCalled())
    await expectDirtySignals()

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await expectCleanSignals()
  })

  it('campaign access dirty composes with a clean parent body and clears without parent edits', async () => {
    const user = userEvent.setup()

    renderAcceptanceRoute(
      buildHarness(
        scalarSchema,
        { title: 'Baseline' },
        {
          toggleableAccess: true,
          fields: baseFields,
        },
      ),
    )

    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Mark access dirty' }))
    await expectComposedDirtySignals()

    await user.click(screen.getByRole('link', { name: 'Leave route' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Clear access dirty' }))
    await expectCleanSignals()
    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('subclass-only unsaved edits prompt on leave and clear without parent body edits', async () => {
    const user = userEvent.setup()

    function SubclassDirtyTrigger() {
      const ctx = useContext(SubclassUnsavedEditsContext)
      return (
        <>
          <button type="button" onClick={() => ctx?.setHasUnsavedEdits(true)}>
            Mark subclass dirty
          </button>
          <button type="button" onClick={() => ctx?.setHasUnsavedEdits(false)}>
            Clear subclass dirty
          </button>
        </>
      )
    }

    function SubclassHarness() {
      return (
        <SubclassUnsavedEditsProvider>
          <SubclassDirtyTrigger />
          {buildHarness(scalarSchema, { title: 'Baseline' }, { fields: baseFields })}
        </SubclassUnsavedEditsProvider>
      )
    }

    renderAcceptanceRoute(<SubclassHarness />)

    await expectCleanSignals()

    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))
    await expectComposedDirtySignals({ saveSessionDirty: false })

    await user.click(screen.getByRole('link', { name: 'Leave route' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Clear subclass dirty' }))
    await expectCleanSignals()
    await leaveAndExpectAwayWithoutPrompt(user)
  })
})
