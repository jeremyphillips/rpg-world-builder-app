import { useContext, type ReactElement } from 'react'
import { describe, expect, it, vi, type MutableRefObject } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import {
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
  type DefaultValues,
  type FieldValues,
} from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z, type ZodType } from 'zod'
import {
  Form,
  FormSessionBaselineProvider,
  useFormBodyUnsaved,
  useSchemaFormBaseline,
  type FormItem,
} from '@rpg/ui/form'

import {
  FormUnsavedChangesGuard,
  type FormLeaveGuardInFormNavigation,
} from './form-unsaved-changes-guard'
import type { UnsavedChangesConfirmController } from './use-unsaved-changes-confirm'
import { SubclassUnsavedEditsProvider } from '@/features/content/classes/hooks/subclass-unsaved-edits-context'
import { SubclassUnsavedEditsContext } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'
import { CONTENT_FORM_TAB_SEARCH_PARAM } from '@/features/content/lib/forms/shells/layout/content-form-tab-search.lib'
import { useUnsavedChangesConfirm } from './use-unsaved-changes-confirm'
import { renderWithDataRouter } from './test-router'

function SessionBaselineShell<T extends FieldValues>({
  form,
  baseline,
  children,
}: {
  form: ReturnType<typeof useForm<T>>
  baseline: DefaultValues<T>
  children: React.ReactNode
}) {
  const session = useSchemaFormBaseline(form, baseline)
  return (
    <FormProvider {...form}>
      <FormSessionBaselineProvider value={session}>{children}</FormSessionBaselineProvider>
    </FormProvider>
  )
}

interface TestValues {
  name: string
}

interface ConditionalTestValues {
  name: string
  showNotes: boolean
  notes: string
}

function DirtyForm() {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function DirtyFormWithExternalGuardBody({
  guardRef,
}: {
  guardRef: MutableRefObject<UnsavedChangesConfirmController | null>
}) {
  const form = useFormContext<TestValues>()
  const isDirty = useFormBodyUnsaved()
  const discardGuard = useUnsavedChangesConfirm({ isDirty })
  guardRef.current = discardGuard

  return (
    <>
      {discardGuard.dialog}
      <FormUnsavedChangesGuard discardGuard={discardGuard} renderDialog={false} />
      <label htmlFor="name-external">Name</label>
      <input id="name-external" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </>
  )
}

function DirtyFormWithExternalGuard({
  guardRef,
}: {
  guardRef: MutableRefObject<UnsavedChangesConfirmController | null>
}) {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <DirtyFormWithExternalGuardBody guardRef={guardRef} />
    </SessionBaselineShell>
  )
}

function ConditionalHiddenFieldForm() {
  const baseline = { name: 'Original', showNotes: false, notes: 'seed' }
  const form = useForm<ConditionalTestValues>({
    defaultValues: baseline,
    shouldUnregister: true,
  })
  const showNotes = useWatch({ control: form.control, name: 'showNotes' })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <label htmlFor="show-notes">
        <input id="show-notes" type="checkbox" {...form.register('showNotes')} />
        Show notes
      </label>
      {showNotes ? (
        <>
          <label htmlFor="notes">Notes</label>
          <input id="notes" aria-label="Notes" {...form.register('notes')} />
        </>
      ) : null}
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function BackNavigationForm() {
  const navigate = useNavigate()
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <button type="button" onClick={() => navigate(-1)}>
        Back
      </button>
    </SessionBaselineShell>
  )
}

function PostSaveLeaveGuard({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const isDirty = useFormBodyUnsaved()
  const discardGuard = useUnsavedChangesConfirm({
    isDirty,
  })

  return (
    <>
      {discardGuard.dialog}
      <FormUnsavedChangesGuard discardGuard={discardGuard} renderDialog={false} />
      <button
        type="button"
        onClick={() => {
          discardGuard.runTrusted(() => navigate('/away'))
        }}
      >
        Save and leave
      </button>
    </>
  )
}

function PostSaveNavigationForm() {
  const navigate = useNavigate()
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <PostSaveLeaveGuard navigate={navigate} />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
    </SessionBaselineShell>
  )
}

function DirtyFormWithExtraFalse() {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard extraUnsavedEdits={false} />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function CleanFormWithExtraTrue() {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard extraUnsavedEdits />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function PendingForm() {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard pending />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function SubclassDirtyTrigger() {
  const ctx = useContext(SubclassUnsavedEditsContext)
  return (
    <button type="button" onClick={() => ctx?.setHasUnsavedEdits(true)}>
      Mark subclass dirty
    </button>
  )
}

function DirtyTabbedForm({
  inFormNavigation,
  pending = false,
  extraUnsavedEdits,
}: {
  inFormNavigation?: FormLeaveGuardInFormNavigation
  pending?: boolean
  extraUnsavedEdits?: boolean
}) {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard
        inFormNavigation={inFormNavigation}
        pending={pending}
        extraUnsavedEdits={extraUnsavedEdits}
      />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to={{ pathname: '/form', search: '?tab=extra' }}>Switch tab</Link>
      <Link to={{ pathname: '/form', search: '?other=1' }}>Other param</Link>
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

function renderFormRoute(element: ReactElement) {
  return renderWithDataRouter(
    [
      { path: '/form', element },
      { path: '/away', element: <div>Away page</div> },
    ],
    { initialEntries: ['/form'] },
  )
}

function renderDirtyForm() {
  return renderFormRoute(<DirtyForm />)
}

function renderDirtyFormWithExternalGuard(
  guardRef: MutableRefObject<UnsavedChangesConfirmController | null>,
) {
  return renderFormRoute(<DirtyFormWithExternalGuard guardRef={guardRef} />)
}

const guardedRichTextFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name', required: true },
  { type: 'richtext', name: 'description', label: 'Description' },
]

function renderGuardedRichTextForm<TValues extends FieldValues>(
  schema: ZodType<TValues>,
  defaultValues: DefaultValues<TValues>,
) {
  return renderFormRoute(
    <Form
      schema={schema}
      fields={guardedRichTextFields}
      defaultValues={defaultValues}
      onSubmit={() => undefined}
      footer={() => (
        <>
          <FormUnsavedChangesGuard />
          <Link to="/away">Leave</Link>
        </>
      )}
    />,
  )
}

async function awaitGuardedRichTextFormReady() {
  await screen.findByRole('textbox', { name: 'Description' })
  await waitFor(() => {
    expect(screen.getByRole('link', { name: 'Leave' })).toBeInTheDocument()
  })
}

async function editNameToChanged(user: UserEvent) {
  await user.clear(screen.getByRole('textbox', { name: 'Name' }))
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Changed')
}

async function leaveAndExpectAwayWithoutPrompt(user: UserEvent) {
  await user.click(screen.getByRole('link', { name: 'Leave' }))

  expect(await screen.findByText('Away page')).toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
}

function dispatchWindowBeforeUnload() {
  const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent
  const preventDefault = vi.spyOn(event, 'preventDefault')
  window.dispatchEvent(event)
  return { event, preventDefault }
}

function DisabledBeforeUnloadForm() {
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <FormUnsavedChangesGuard enabled={false} />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
    </SessionBaselineShell>
  )
}

function RoundTripLeaveBody({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const isDirty = useFormBodyUnsaved()
  const discardGuard = useUnsavedChangesConfirm({ isDirty })

  return (
    <>
      {discardGuard.dialog}
      <FormUnsavedChangesGuard discardGuard={discardGuard} renderDialog={false} />
      <button type="button" onClick={() => discardGuard.runTrusted(() => navigate('/away'))}>
        Save and leave
      </button>
    </>
  )
}

function RoundTripLeaveForm() {
  const navigate = useNavigate()
  const baseline = { name: 'Original' }
  const form = useForm<TestValues>({ defaultValues: baseline })

  return (
    <SessionBaselineShell form={form} baseline={baseline}>
      <RoundTripLeaveBody navigate={navigate} />
      <label htmlFor="name">Name</label>
      <input id="name" aria-label="Name" {...form.register('name')} />
      <Link to="/away">Leave</Link>
    </SessionBaselineShell>
  )
}

describe('FormUnsavedChangesGuard', () => {
  it('allows navigation when the form is clean', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('prompts before navigating away from a dirty form', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('Discard changes?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Keep editing' })).toBeInTheDocument()
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('continues navigation when the user confirms discard', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))
    await user.click(await screen.findByRole('button', { name: 'Discard' }))

    expect(await screen.findByText('Away page')).toBeInTheDocument()
  })

  it('stays on the form when the user keeps editing', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))
    await user.click(await screen.findByRole('button', { name: 'Keep editing' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed')
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('allows navigation when hidden unregistered fields make isDirty true without user edits', async () => {
    const user = userEvent.setup()
    renderFormRoute(<ConditionalHiddenFieldForm />)

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('allows navigation when an empty rich text description initializes without user edits', async () => {
    const user = userEvent.setup()
    const schema = z.object({
      name: z.string().min(1),
      description: z.string().optional(),
    })

    renderGuardedRichTextForm(schema, { name: 'Test item', description: undefined })
    await awaitGuardedRichTextFormReady()

    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('allows navigation when a plain-text catalog description initializes without user edits', async () => {
    const user = userEvent.setup()
    const schema = z.object({
      name: z.string().min(1),
      slug: z.string().optional(),
      description: z.string().optional(),
    })

    renderGuardedRichTextForm(schema, {
      name: 'Athletics',
      description: 'Jump farther than normal, stay afloat in rough water, or break something.',
    })
    await awaitGuardedRichTextFormReady()

    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('allows trusted navigation while the form is still dirty', async () => {
    const user = userEvent.setup()
    renderFormRoute(<PostSaveNavigationForm />)

    await editNameToChanged(user)
    await user.click(screen.getByRole('button', { name: 'Save and leave' }))

    expect(await screen.findByText('Away page')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('still prompts when extraUnsavedEdits is false but body fields are dirty', async () => {
    const user = userEvent.setup()
    renderFormRoute(<DirtyFormWithExtraFalse />)

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('prompts when extraUnsavedEdits is true even if body fields are clean', async () => {
    const user = userEvent.setup()
    renderFormRoute(<CleanFormWithExtraTrue />)

    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('allows navigation after reverting dirty fields to their baseline', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Original')
    await leaveAndExpectAwayWithoutPrompt(user)
  })

  it('continues POP back navigation when the user confirms discard', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        { path: '/start', element: <div>Start page</div> },
        { path: '/form', element: <BackNavigationForm /> },
      ],
      { initialEntries: ['/start', '/form'], initialIndex: 1 },
    )

    await editNameToChanged(user)
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(await screen.findByRole('button', { name: 'Discard' }))

    expect(await screen.findByText('Start page')).toBeInTheDocument()
  })

  it('blocks navigation while pending without opening the discard dialog', async () => {
    const user = userEvent.setup()
    renderFormRoute(<PendingForm />)

    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
  })

  it('allows dirty in-form tab search changes when the guard declares tab params', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <DirtyTabbedForm
              inFormNavigation={{
                inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
              }}
            />
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Switch tab' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed')
  })

  it('prompts on dirty tab search changes without an in-form declaration', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        { path: '/form', element: <DirtyTabbedForm /> },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Switch tab' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('prompts on dirty non-declared search param changes', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <DirtyTabbedForm
              inFormNavigation={{
                inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
              }}
            />
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Other param' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('blocks in-form tab navigation while pending without a discard dialog', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <DirtyTabbedForm
              pending
              inFormNavigation={{
                inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
              }}
            />
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await user.click(screen.getByRole('link', { name: 'Switch tab' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
  })

  it('still prompts on pathname leave when extraUnsavedEdits is true', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <DirtyTabbedForm
              extraUnsavedEdits
              inFormNavigation={{
                inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
              }}
            />
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('allows dirty in-form tab navigation when only extraUnsavedEdits is true', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <DirtyTabbedForm
              extraUnsavedEdits
              inFormNavigation={{
                inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
              }}
            />
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await user.click(screen.getByRole('link', { name: 'Switch tab' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
  })

  it('prompts on pathname leave when subclass edits are dirty but body fields are clean', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <SubclassUnsavedEditsProvider>
              <SubclassDirtyTrigger />
              <DirtyTabbedForm
                inFormNavigation={{
                  inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
                }}
              />
            </SubclassUnsavedEditsProvider>
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))
    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('dismisses the dialog on Escape like Keep editing', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed')
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('clears bypass and does not stack dialogs when router proceed is interrupted', async () => {
    const user = userEvent.setup()
    const guardRef: MutableRefObject<UnsavedChangesConfirmController | null> = { current: null }
    renderDirtyFormWithExternalGuard(guardRef)

    await editNameToChanged(user)
    guardRef.current?.request(() => {
      /* Router proceed that never settles to a new location */
    })
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(guardRef.current?.hasArmedBypass()).toBe(true))
    guardRef.current?.onProceedInterrupted({ blockerStillBlocked: true })

    await waitFor(() => {
      expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    })
    expect(guardRef.current?.hasArmedBypass()).toBe(false)
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('link', { name: 'Leave' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('can repeat discard after keeping editing', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))
    await user.click(await screen.findByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('link', { name: 'Leave' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(await screen.findByText('Away page')).toBeInTheDocument()
  })

  it('does not reuse a save-and-leave bypass on a later dirty leave', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        { path: '/form', element: <RoundTripLeaveForm /> },
        {
          path: '/away',
          element: (
            <div>
              Away page <Link to="/form">Back to form</Link>
            </div>
          ),
        },
      ],
      { initialEntries: ['/form'] },
    )

    await editNameToChanged(user)
    await user.click(screen.getByRole('button', { name: 'Save and leave' }))
    expect(await screen.findByText('Away page')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Back to form' }))
    await editNameToChanged(user)
    await user.click(screen.getByRole('link', { name: 'Leave' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('does not prevent beforeunload when the form is clean', async () => {
    renderDirtyForm()
    await screen.findByRole('textbox', { name: 'Name' })
    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('prevents beforeunload when the form is dirty', async () => {
    const user = userEvent.setup()
    renderDirtyForm()
    await editNameToChanged(user)

    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).toHaveBeenCalled()
  })

  it('does not prevent beforeunload after reverting to baseline', async () => {
    const user = userEvent.setup()
    renderDirtyForm()

    await editNameToChanged(user)
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Original')

    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('prevents beforeunload when extraUnsavedEdits is true on a clean body', async () => {
    renderFormRoute(<CleanFormWithExtraTrue />)

    await screen.findByRole('link', { name: 'Leave' })
    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).toHaveBeenCalled()
  })

  it('prevents beforeunload when only subclass edits are dirty', async () => {
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <SubclassUnsavedEditsProvider>
              <SubclassDirtyTrigger />
              <DirtyTabbedForm />
            </SubclassUnsavedEditsProvider>
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form'] },
    )

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))

    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).toHaveBeenCalled()
  })

  it('does not attach beforeunload prompting when enabled is false', async () => {
    const user = userEvent.setup()
    renderFormRoute(<DisabledBeforeUnloadForm />)
    await editNameToChanged(user)

    const { preventDefault } = dispatchWindowBeforeUnload()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('allows in-form tab navigation when only subclass edits are dirty', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/form',
          element: (
            <SubclassUnsavedEditsProvider>
              <SubclassDirtyTrigger />
              <DirtyTabbedForm
                inFormNavigation={{
                  inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM],
                }}
              />
            </SubclassUnsavedEditsProvider>
          ),
        },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/form?tab=main'] },
    )

    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))
    await user.click(screen.getByRole('link', { name: 'Switch tab' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
  })
})
