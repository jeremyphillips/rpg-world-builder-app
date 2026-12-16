import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { StatusDot } from '../status-dot'
import { Text } from '../../typography/text'

describe('StatusDot', () => {
  it('renders a decorative dot by default', () => {
    const { container } = render(<StatusDot tone="info" />)
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('renders an optional visible label', () => {
    render(<StatusDot tone="info" label="Unread" />)
    expect(screen.getByText('Unread')).toBeInTheDocument()
  })

  it('spaces dot and label with gap-1.5 and inherits label typography', () => {
    render(
      <Text variant="caption">
        <StatusDot tone="success" label="Active" />
      </Text>,
    )

    const label = screen.getByText('Active')
    expect(label.closest('.inline-flex.items-center.gap-1\\.5')).toBeInTheDocument()
    expect(label).not.toHaveClass('text-style-caption')
    expect(label.closest('p')).toHaveClass('text-style-caption')
  })

  it('applies tone and size variants', () => {
    const { container } = render(<StatusDot tone="success" size="md" />)
    const dot = container.querySelector('[aria-hidden="true"]')
    expect(dot).toHaveClass('bg-semantic-success')
    expect(dot).toHaveClass('size-2.5')
  })

  it('applies the sunken tone for draft and archived states', () => {
    const { container } = render(<StatusDot tone="sunken" />)
    const dot = container.querySelector('[aria-hidden="true"]')
    expect(dot).toHaveClass('bg-sunken')
    expect(dot).toHaveClass('ring-1')
    expect(dot).toHaveClass('ring-border')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<StatusDot tone="info" />)
    await expectNoAxeViolations(container)
  })
})
