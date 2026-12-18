import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { describe, expect, it } from 'vitest'

import {
  MODIFICATION_INDICATOR_EMPHASIS,
  MODIFICATION_INDICATOR_TONE,
  ModificationIndicator,
} from '../modification-indicator.client'

describe('ModificationIndicator', () => {
  it('renders nothing when count is zero', () => {
    const { container } = render(<ModificationIndicator count={0} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders uncounted Modified when count is omitted', () => {
    render(<ModificationIndicator />)

    expect(screen.getByText('Modified')).toBeInTheDocument()
  })

  it('renders a counted label when count is positive', () => {
    render(<ModificationIndicator count={2} />)

    expect(screen.getByText('2 modified')).toBeInTheDocument()
  })

  it('uses the modified content-state glyph at the matching icon size step', () => {
    const { rerender } = render(<ModificationIndicator count={1} size="sm" />)

    let icon = document.querySelector('[data-icon="file-pen"]')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveClass('ui-icon--xs')
    expect(screen.getByText('1 modified').closest('.text-style-micro')).toBeInTheDocument()

    rerender(<ModificationIndicator count={1} size="md" />)
    icon = document.querySelector('[data-icon="file-pen"]')
    expect(icon).toHaveClass('ui-icon--md')
    expect(screen.getByText('1 modified').closest('.text-style-caption')).toBeInTheDocument()
  })

  it('applies the canonical semantic text tone', () => {
    render(<ModificationIndicator />)

    const label = screen.getByText('Modified')
    expect(label).toHaveClass(
      'ui-semantic-text',
      `ui-semantic-text--${MODIFICATION_INDICATOR_TONE}`,
      `ui-semantic-text--emphasis-${MODIFICATION_INDICATOR_EMPHASIS}`,
    )
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<ModificationIndicator count={3} />)

    await expectNoAxeViolations(container)
  })
})
