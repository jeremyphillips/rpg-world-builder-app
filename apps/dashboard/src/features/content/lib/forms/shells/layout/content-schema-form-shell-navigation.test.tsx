import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useContext } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { TabbedFormTab } from '@rpg/ui/form'

import { SubclassUnsavedEditsProvider } from '@/features/content/classes/hooks/subclass-unsaved-edits-context'
import { SubclassUnsavedEditsContext } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'
import { renderWithDataRouter } from '@/lib/test-router'
import { ContentSchemaFormShell } from './content-schema-form-shell'

import type * as ContentFormShellLayoutLib from './content-form-shell-layout.lib'

vi.mock('./content-form-shell-layout.lib', async (importOriginal) => {
  const actual = await importOriginal<typeof ContentFormShellLayoutLib>()
  return {
    ...actual,
    ContentFormHeader: () => null,
  }
})

vi.mock('../../validation/content-form-publish-validation.client', () => ({
  ContentFormPublishValidationBridge: () => null,
}))

vi.mock('./content-create-publish-validation-bridge.client', () => ({
  ContentCreatePublishValidationBridge: () => null,
}))

vi.mock('../../validation/content-draft-publish-validation-surface.client', () => ({
  ContentDraftPublishValidationSurfaceBridge: () => null,
}))

vi.mock('../edit/content-edit-publish-bridge', () => ({
  ContentEditPublishBridge: () => null,
}))

vi.mock('../../preview/content-preview-rail', () => ({
  ContentPreviewRail: () => null,
  ContentPreviewCompactTrigger: () => null,
}))

vi.mock('../../preview/content-preview-ui-context', () => ({
  ContentPreviewUiProvider: ({ children }: { children: React.ReactNode }) => children,
}))

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  notes: z.string().min(1, 'Notes are required'),
})

const tabs: TabbedFormTab[] = [
  {
    id: 'main',
    label: 'Main',
    fields: [{ type: 'text', name: 'name', label: 'Name', required: true }],
  },
  {
    id: 'extra',
    label: 'Extra',
    fields: [{ type: 'text', name: 'notes', label: 'Notes', required: true }],
  },
]

const headerProps = {
  def: {
    nameField: () => ({ type: 'text' as const, name: 'name', label: 'Name' }),
  },
  ctx: { validationIntent: 'draft' as const },
} as never

type ShellHarnessProps = {
  formKey?: string
  submitPending?: boolean
  defaultValues?: { name: string; notes: string }
}

function ShellHarness({
  formKey = 'content-test',
  submitPending = false,
  defaultValues = { name: 'Original', notes: 'Seed notes' },
}: ShellHarnessProps) {
  const navigate = useNavigate()
  const [, setSearchParams] = useSearchParams()

  return (
    <>
      <Link to="/away">Leave page</Link>
      <Link to={{ pathname: '.', search: '?tab=extra' }}>In-form tab link</Link>
      <button type="button" onClick={() => setSearchParams({ tab: 'extra' })}>
        Programmatic tab
      </button>
      <button type="button" onClick={() => setSearchParams({ other: '1' })}>
        Set other param
      </button>
      <button type="button" onClick={() => setSearchParams({ tab: 'extra', other: '1' })}>
        Set tab and other
      </button>
      <button type="button" onClick={() => navigate(-1)}>
        History back
      </button>
      <ContentSchemaFormShell
        schema={schema}
        formKey={formKey}
        defaultValues={defaultValues}
        formError={null}
        onSubmit={vi.fn()}
        headerProps={headerProps}
        scrollMode="viewport"
        previewEnabled={false}
        formMode="edit"
        submitLabel="Save changes"
        submitPending={submitPending}
        tabs={tabs}
      />
    </>
  )
}

function EntityShellHarness() {
  const { entityId } = useParams() as { entityId: string }

  return <ShellHarness formKey={`entity-${entityId}`} />
}

function SubclassDirtyTrigger() {
  const ctx = useContext(SubclassUnsavedEditsContext)
  return (
    <button type="button" onClick={() => ctx?.setHasUnsavedEdits(true)}>
      Mark subclass dirty
    </button>
  )
}

function ShellHarnessWithSubclass(props: ShellHarnessProps) {
  return (
    <SubclassUnsavedEditsProvider>
      <SubclassDirtyTrigger />
      <ShellHarness {...props} />
    </SubclassUnsavedEditsProvider>
  )
}

function renderShell(initialEntry = '/edit?tab=main', props?: ShellHarnessProps) {
  return renderWithDataRouter(
    [
      { path: '/edit', element: <ShellHarness {...props} /> },
      { path: '/away', element: <div>Away page</div> },
    ],
    { initialEntries: [initialEntry] },
  )
}

async function dirtyMainName(user: ReturnType<typeof userEvent.setup>) {
  const nameInput = await screen.findByRole('textbox', { name: 'Name' })
  await user.clear(nameInput)
  await user.type(nameInput, 'Changed name')
  expect(nameInput).toHaveValue('Changed name')
}

describe('ContentSchemaFormShell navigation (data router)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('allows dirty tab clicks without a discard dialog and pushes search history', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Extra' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')
    expect(screen.getByRole('button', { name: 'Extra' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'History back' }))
    expect(screen.getByRole('button', { name: 'Main' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('allows dirty in-form tab links without a discard dialog', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('link', { name: 'In-form tab link' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')
    await screen.findByRole('textbox', { name: 'Notes' })
  })

  it('allows dirty programmatic tab search writes without a discard dialog', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Programmatic tab' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')
    await screen.findByRole('textbox', { name: 'Notes' })
  })

  it('allows dirty validation Review navigation without a discard dialog', async () => {
    const user = userEvent.setup()
    renderShell('/edit?tab=main', { defaultValues: { name: 'Valid', notes: '' } })

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Review Extra' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')
    await screen.findByRole('textbox', { name: 'Notes' })
  })

  it('allows dirty history back and forward between tab entries', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Extra' }))
    await screen.findByRole('textbox', { name: 'Notes' })

    await user.click(screen.getByRole('button', { name: 'Main' }))
    await screen.findByRole('textbox', { name: 'Name' })

    await user.click(screen.getByRole('button', { name: 'History back' }))
    await screen.findByRole('textbox', { name: 'Notes' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')

    await user.click(screen.getByRole('button', { name: 'Extra' }))
    await screen.findByRole('textbox', { name: 'Notes' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('still prompts on pathname leave when dirty', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('link', { name: 'Leave page' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('still prompts when navigating to another entity on the same route pattern', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        {
          path: '/edit/:entityId',
          element: (
            <>
              <Link to="/edit/other-entity?tab=main">Other entity</Link>
              <EntityShellHarness />
            </>
          ),
        },
      ],
      { initialEntries: ['/edit/first-entity?tab=main'] },
    )

    await dirtyMainName(user)
    await user.click(screen.getByRole('link', { name: 'Other entity' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('prompts on dirty non-tab search param changes', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Set other param' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('prompts when tab changes include a non-declared param', async () => {
    const user = userEvent.setup()
    renderShell()

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Set tab and other' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('blocks navigation while pending without a discard dialog', async () => {
    const user = userEvent.setup()
    renderShell('/edit?tab=main', { submitPending: true })

    await dirtyMainName(user)
    await user.click(screen.getByRole('button', { name: 'Extra' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Extra' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Changed name')
  })

  it('still prompts on pathname leave when subclass edits are dirty but body fields are clean', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        { path: '/edit', element: <ShellHarnessWithSubclass /> },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/edit?tab=main'] },
    )

    await screen.findByRole('textbox', { name: 'Name' })
    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))
    await user.click(screen.getByRole('link', { name: 'Leave page' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.queryByText('Away page')).not.toBeInTheDocument()
  })

  it('allows tab navigation when only subclass edits are dirty', async () => {
    const user = userEvent.setup()
    renderWithDataRouter(
      [
        { path: '/edit', element: <ShellHarnessWithSubclass /> },
        { path: '/away', element: <div>Away page</div> },
      ],
      { initialEntries: ['/edit?tab=main'] },
    )

    await screen.findByRole('textbox', { name: 'Name' })
    await user.click(screen.getByRole('button', { name: 'Mark subclass dirty' }))
    await user.click(screen.getByRole('button', { name: 'Extra' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await screen.findByRole('textbox', { name: 'Notes' })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Original')
  })
})
