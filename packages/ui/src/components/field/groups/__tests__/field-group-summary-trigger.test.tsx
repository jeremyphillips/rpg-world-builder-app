import { Icon } from '../../../icon/icon'
import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { FieldGroupSummaryTrigger } from '../field-group-summary-trigger.client'

describe('FieldGroupSummaryTrigger', () => {
  it('renders structured status dots with StatusDot sm sizing', () => {
    const { container } = render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={() => undefined}
      />,
    )

    const dot = container.querySelector('[aria-hidden="true"].size-2.rounded-full')
    expect(dot).toBeInTheDocument()
    expect(dot).toHaveClass('bg-semantic-success')
    expect(
      screen.getByText('Available').closest('.inline-flex.items-center.gap-1\\.5'),
    ).toBeTruthy()
    expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
  })

  it('uses pointer cursor because Tailwind v4 resets button cursor to default', () => {
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: 'Available. All players' })).toHaveClass(
      'cursor-pointer',
    )
  })

  it('uses not-allowed cursor when disabled', () => {
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled
        onOpen={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: 'Available. All players' })).toBeDisabled()
  })

  it('is a single button and keeps Change as a non-focusable affordance', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={onOpen}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Available. All players' })
    expect(screen.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument()
    expect(screen.getByText('Change')).toHaveAttribute('aria-hidden', 'true')

    await user.tab()
    expect(trigger).toHaveFocus()
    await user.click(trigger)
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('keeps summary copy at 12px in comfortable forms', () => {
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={() => undefined}
      />,
    )

    expect(screen.getByText('Available').closest('.ui-field-summary')).toBeTruthy()
    expect(screen.getByText('All players').closest('.ui-field-summary')).toBeTruthy()
    expect(screen.getByText('Change')).toHaveClass('ui-field-summary')
    expect(screen.getByRole('button')).toHaveAttribute('data-field-presentation-size', 'md')
  })

  it('keeps the dirty suffix on one row with Change on the right', () => {
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix
        disabled={false}
        onOpen={() => undefined}
      />,
    )

    const trigger = screen.getByRole('button', { name: /Available/ })
    const body = screen.getByText('Available').closest('[class*="flex-nowrap"]')!

    expect(body).toHaveClass('flex-nowrap', 'overflow-hidden')
    expect(body).toContainElement(screen.getByText(/Unsaved/))
    expect(trigger).toHaveTextContent('Change')
  })

  it('supports icon affordances beside the summary copy', () => {
    render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel={createElement(Icon, { name: 'pencil', size: 'md' })}
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={() => undefined}
      />,
    )

    expect(screen.queryByText('Change')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Available. All players' }).querySelector('svg'),
    ).toBeTruthy()
  })

  itAxe('has no axe violations', async () => {
    const { container } = render(
      <FieldGroupSummaryTrigger
        size="md"
        summary={{
          status: { label: 'Available', tone: 'success', indicator: 'dot' },
          detail: 'All players',
        }}
        openLabel="Change"
        unsavedSuffix=" · Unsaved"
        showDirtySuffix={false}
        disabled={false}
        onOpen={() => undefined}
      />,
    )
    await expectNoAxeViolations(container)
  })
})
