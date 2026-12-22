/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { FormShellFooterScope, FormShellFooterSlot } from '../chrome/form-shell-footer.context'
import { FormShellSubmitButton } from '../chrome/form-shell-submit-button'
import type { FormItem } from '../field-config'
import { Form } from './form.client'
import {
  TabbedForm,
  TABBED_FORM_SECTIONS_ARIA_LABEL,
  type TabbedFormTab,
} from './tabbed-form.client'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  notes: z.string().optional(),
})

type Values = z.infer<typeof schema>

const fields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name', required: true },
  { type: 'text', name: 'notes', label: 'Notes' },
]

const tabs: TabbedFormTab[] = [
  {
    id: 'identity',
    label: 'Identity',
    fields: [{ type: 'text', name: 'name', label: 'Name', required: true }],
  },
  {
    id: 'notes',
    label: 'Notes',
    fields: [{ type: 'text', name: 'notes', label: 'Notes' }],
  },
]

type ShellKind = 'form' | 'tabbed'

function renderMatrixShell(
  kind: ShellKind,
  options: {
    sticky?: boolean
    documentScroll?: boolean
    externalFooter?: boolean
    header?: React.ReactNode
    contentWrapper?: (content: React.ReactNode) => React.ReactNode
    aside?: React.ReactNode
    formError?: string
    scrollBodyClassName?: string
    footer?: React.ReactNode
  } = {},
) {
  const {
    sticky = kind === 'tabbed',
    documentScroll = false,
    externalFooter = false,
    header,
    contentWrapper,
    aside,
    formError,
    scrollBodyClassName,
    footer = <button type="submit">Save</button>,
  } = options

  const shellProps = {
    schema,
    onSubmit: () => undefined,
    formError,
    header,
    contentWrapper,
    scrollBodyClassName,
    externalFooter,
    footer,
  }

  if (externalFooter) {
    return render(
      <FormShellFooterScope>
        {kind === 'form' ? (
          <Form<Values>
            {...shellProps}
            fields={fields}
            stickyFooter={sticky}
            documentScroll={documentScroll}
          />
        ) : (
          <TabbedForm<Values>
            {...shellProps}
            tabs={tabs}
            stickyChrome={sticky}
            documentScroll={documentScroll}
            aside={aside}
          />
        )}
        <footer data-testid="external-footer-mount">
          <FormShellFooterSlot />
        </footer>
      </FormShellFooterScope>,
    )
  }

  if (kind === 'form') {
    return render(
      <Form<Values>
        {...shellProps}
        fields={fields}
        stickyFooter={sticky}
        documentScroll={documentScroll}
      />,
    )
  }

  return render(
    <TabbedForm<Values>
      {...shellProps}
      tabs={tabs}
      stickyChrome={sticky}
      documentScroll={documentScroll}
      aside={aside}
    />,
  )
}

function getScrollRegion(kind: ShellKind): HTMLElement | null {
  if (kind === 'tabbed') {
    const nav = screen.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    return nav.closest('.overflow-y-auto')
  }
  const input = screen.getByRole('textbox', { name: /name/i })
  return input.closest('.overflow-y-auto')
}

describe.each<ShellKind>(['form', 'tabbed'])('shared shell layout matrix (%s)', (kind) => {
  it('uses docked bounded scroll with a docked actions bar', () => {
    const { container } = renderMatrixShell(kind, { sticky: true, documentScroll: false })

    expect(container.querySelector('.form-scroll-body-container')).not.toBeNull()
    expect(screen.getByRole('toolbar', { name: 'Form actions' })).toHaveClass(
      'ui-form-actions-bar--docked',
    )
    expect(getScrollRegion(kind)).not.toBeNull()
  })

  it('uses document-sticky placement without a bounded inner scroller', () => {
    const { container } = renderMatrixShell(kind, { sticky: true, documentScroll: true })

    expect(container.querySelector('.form-scroll-body-container')).toBeNull()
    const toolbar = screen.getByRole('toolbar', { name: 'Form actions' })
    expect(toolbar).toHaveClass('ui-form-actions-bar--sticky')
    expect(toolbar).not.toHaveClass('ui-form-actions-bar--docked')
    expect(getScrollRegion(kind)).toBeNull()
  })

  it('uses plain flow without the actions toolbar chrome', () => {
    renderMatrixShell(kind, { sticky: false, documentScroll: false, formError: 'Blocked.' })

    expect(screen.queryByRole('toolbar', { name: 'Form actions' })).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Blocked.')
  })

  it('publishes footer actions through the external footer model', () => {
    renderMatrixShell(kind, {
      sticky: true,
      documentScroll: true,
      externalFooter: true,
      formError: 'Server error.',
      footer: <FormShellSubmitButton>Save</FormShellSubmitButton>,
    })

    expect(screen.queryByRole('toolbar', { name: 'Form actions' })).not.toBeInTheDocument()
    expect(screen.getByTestId('external-footer-mount')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Server error.')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('does not create a docked scroller when externalFooter wins over document scroll', () => {
    const { container } = renderMatrixShell(kind, {
      sticky: true,
      documentScroll: true,
      externalFooter: true,
    })

    expect(container.querySelector('.form-scroll-body-container')).toBeNull()
    expect(getScrollRegion(kind)).not.toBeNull()
  })

  it('keeps the header outside contentWrapper and inside the scroll region', () => {
    renderMatrixShell(kind, {
      sticky: true,
      documentScroll: false,
      header: <p data-testid="shell-header">Header</p>,
      contentWrapper: (content) => <section data-testid="wrapped-fields">{content}</section>,
    })

    const header = screen.getByTestId('shell-header')
    const wrapper = screen.getByTestId('wrapped-fields')
    const scrollRegion = header.closest('.overflow-y-auto')

    expect(wrapper).not.toContainElement(header)
    expect(scrollRegion).toContainElement(header)
    expect(scrollRegion).toContainElement(wrapper)
  })

  it('keeps peer field stack gap inside contentWrapper chrome', () => {
    renderMatrixShell(kind, {
      sticky: true,
      documentScroll: false,
      contentWrapper: (content) => (
        <div data-testid="chrome-body" className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
          {content}
        </div>
      ),
    })

    const chromeBody = screen.getByTestId('chrome-body')
    // Default Form density is comfortable → gap-6. Body chrome has no gap of its own.
    expect(chromeBody.firstElementChild).toHaveClass('gap-6')
    expect(chromeBody).toContainElement(screen.getByRole('textbox', { name: /name/i }))
  })

  it('applies scrollBodyClassName inset inside the shared scroll slot in docked mode', () => {
    renderMatrixShell(kind, {
      sticky: true,
      documentScroll: false,
      scrollBodyClassName: 'pt-8',
    })

    const scrollRegion = getScrollRegion(kind)
    expect(scrollRegion?.className).not.toContain('pt-8')
    const inset = scrollRegion?.querySelector('[aria-hidden="true"]')
    expect(inset).toHaveClass('pt-8', 'shrink-0')
  })

  it('applies scrollBodyClassName inset inside the shared scroll slot in document-sticky mode', () => {
    const { container } = renderMatrixShell(kind, {
      sticky: true,
      documentScroll: true,
      scrollBodyClassName: 'pt-8',
    })

    expect(container.querySelector('.form-scroll-body-container')).toBeNull()
    expect(getScrollRegion(kind)).toBeNull()
    const inset = container.querySelector('[aria-hidden="true"].pt-8')
    expect(inset).toHaveClass('pt-8', 'shrink-0')
    const nameField = screen.getByRole('textbox', { name: /name/i })
    expect(
      inset!.compareDocumentPosition(nameField) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})

describe('shared shell layout matrix (tabbed-only)', () => {
  it('renders aside beside the form column in docked mode', () => {
    renderMatrixShell('tabbed', {
      sticky: true,
      aside: <aside data-testid="preview-aside">Preview</aside>,
    })

    expect(screen.getByTestId('preview-aside').parentElement).toHaveClass('ui-tabbed-form__aside')
    expect(screen.getByRole('toolbar', { name: 'Form actions' }).parentElement).toHaveClass(
      'ui-tabbed-form__body',
    )
    expect(screen.getByTestId('preview-aside').closest('.ui-tabbed-form')).not.toBeNull()
  })

  it('renders aside with external footer without dropping the rail', () => {
    const { container } = renderMatrixShell('tabbed', {
      sticky: false,
      externalFooter: true,
      aside: <aside data-testid="preview-aside">Preview</aside>,
    })

    expect(screen.getByTestId('preview-aside')).toBeInTheDocument()
    expect(container.querySelector('.ui-tabbed-form__aside')).not.toBeNull()
    expect(container.querySelector('.form-scroll-body-container')).toBeNull()
  })

  it('keeps validation summary in footer chrome after failed submit', async () => {
    const user = userEvent.setup()
    renderMatrixShell('tabbed', {
      sticky: true,
      footer: <button type="submit">Save</button>,
    })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    const toolbar = screen.getByRole('toolbar', { name: 'Form actions' })
    expect(toolbar).toContainElement(screen.getByRole('status'))
    expect(within(toolbar).getByText(/fields need attention/i)).toBeInTheDocument()
  })

  it('portals validation summary into the external footer mount', async () => {
    const user = userEvent.setup()
    renderMatrixShell('tabbed', {
      sticky: false,
      externalFooter: true,
      footer: <FormShellSubmitButton>Save</FormShellSubmitButton>,
    })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    const externalFooter = screen.getByTestId('external-footer-mount')
    expect(externalFooter).toContainElement(screen.getByRole('status'))
    expect(screen.queryByRole('toolbar', { name: 'Form actions' })).not.toBeInTheDocument()
  })
})
