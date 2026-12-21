/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createAvailabilityVisibilityItems } from '@/lib/campaign-availability/availability-visibility-supplement'
import { resolveAvailabilityVisibilitySummary } from '@/lib/campaign-availability/availability-visibility-summary.lib'

import { ResultSummary } from './overview-result-summary'

describe('ResultSummary', () => {
  it('renders a polite visible count', () => {
    const { container } = render(<ResultSummary visibleCount={10} />)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('10 results')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(container.firstChild).toHaveClass('text-style-caption')
  })

  it('uses a caller noun without a visibility supplement', () => {
    render(<ResultSummary visibleCount={2} primaryLabel="2 users" />)
    expect(screen.getByRole('status')).toHaveTextContent('2 users')
    expect(screen.queryByText('2 results')).not.toBeInTheDocument()
  })

  it('joins a visibility supplement and its action', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const { container } = render(
      <ResultSummary
        visibleCount={14}
        supplements={[
          {
            label: '1 unavailable',
            action: {
              label: 'Show',
              accessibleName: 'Show all campaign availability states',
              onClick,
            },
          },
        ]}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('14 results · 1 unavailable · Show')
    expect(container).not.toHaveTextContent(/\d+ available\b/)
    const action = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(action).toHaveClass('ui-button--xs')
    await user.click(action)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('splices availability items into one metadata row without nesting', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    const summary = resolveAvailabilityVisibilitySummary({
      mode: 'available',
      unavailableCount: 2,
    })
    if (!summary) throw new Error('expected visibility summary')

    const { container } = render(
      <ResultSummary
        visibleCount={9}
        supplements={[
          {
            items: createAvailabilityVisibilityItems({
              compactCount: true,
              summary,
              onAction,
            }),
          },
        ]}
      />,
    )

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('9 results · 2 unavailable · Show')
    expect(status.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(2)

    const action = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(action).toHaveClass('ui-button--xs')
    await user.click(action)
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('embeds a domain-owned content supplement without resizing its action', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()

    render(
      <ResultSummary
        visibleCount={9}
        supplements={[
          {
            content: (
              <button
                type="button"
                className="ui-button ui-button--text ui-button--xs"
                aria-label="Show all campaign availability states"
                onClick={onAction}
              >
                Show
              </button>
            ),
          },
        ]}
      />,
    )

    const action = screen.getByRole('button', { name: 'Show all campaign availability states' })
    expect(action).toHaveClass('ui-button--xs')
    expect(action).not.toHaveClass('ui-button--sm')
    await user.click(action)
    expect(onAction).toHaveBeenCalledOnce()
  })
})
