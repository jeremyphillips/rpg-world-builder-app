import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ContentSchemaFormShell } from './content-schema-form-shell'
import type { TabbedFormTab } from '@rpg/ui/form'

const capturedFormProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }))
const capturedTabbedProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }))

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@rpg/ui/form')>()
  return {
    ...actual,
    Form: (props: Record<string, unknown>) => {
      capturedFormProps.current = props
      return <div data-testid="content-form-shell" />
    },
    TabbedForm: (props: Record<string, unknown>) => {
      capturedTabbedProps.current = props
      return <div data-testid="content-tabbed-form-shell" />
    },
  }
})

vi.mock('./content-form-shell-layout.lib', () => ({
  ContentFormHeader: () => null,
  ContentFormSaveFooter: () => null,
}))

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

const schema = z.object({ name: z.string() })
const fields = [{ type: 'text' as const, name: 'name', label: 'Name' }]
const tabs: TabbedFormTab[] = [
  { id: 'main', label: 'Main', fields },
  { id: 'extra', label: 'Extra', fields: [] },
]

const headerProps = {
  def: {
    nameField: () => ({ type: 'text' as const, name: 'name', label: 'Name' }),
  },
  ctx: { validationIntent: 'draft' as const },
} as never

function renderShell(scrollMode: 'viewport' | 'document', tabbed: boolean) {
  capturedFormProps.current = null
  capturedTabbedProps.current = null

  return render(
    <MemoryRouter>
      <ContentSchemaFormShell
        schema={schema}
        formKey="content-test"
        formError={null}
        onSubmit={vi.fn()}
        headerProps={headerProps}
        scrollMode={scrollMode}
        previewEnabled={false}
        formMode="edit"
        submitLabel="Save"
        submitPending={false}
        fields={tabbed ? undefined : fields}
        tabs={tabbed ? tabs : undefined}
      />
    </MemoryRouter>,
  )
}

describe('ContentSchemaFormShell scroll ownership', () => {
  beforeEach(() => {
    capturedFormProps.current = null
    capturedTabbedProps.current = null
  })

  it.each([
    { tabbed: false, label: 'non-tab' },
    { tabbed: true, label: 'tabbed' },
  ])('viewport mode keeps docked shell props for $label forms', ({ tabbed }) => {
    renderShell('viewport', tabbed)

    const props = tabbed ? capturedTabbedProps.current : capturedFormProps.current
    expect(props).not.toBeNull()

    if (tabbed) {
      expect(props?.documentScroll).toBe(false)
      expect(props?.scrollBodyClassName).toBe('pt-8')
      expect(props?.stickyChrome ?? true).toBe(true)
    } else {
      expect(props?.documentScroll).toBe(false)
      expect(props?.scrollBodyClassName).toBe('pt-8')
      expect(props?.stickyFooter).toBe(true)
    }
  })

  it('document mode uses document-sticky scroll instead of viewport docked chrome', () => {
    renderShell('document', true)

    expect(capturedTabbedProps.current?.documentScroll).toBe(true)
    expect(capturedTabbedProps.current?.scrollBodyClassName).toBeUndefined()
  })
})
