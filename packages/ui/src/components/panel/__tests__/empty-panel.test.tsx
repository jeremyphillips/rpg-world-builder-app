import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { EmptyPanel } from '../empty-panel.client'
import { EMPTY_PANEL_CLASS_SPECS } from '../empty-panel.variants'

const emptyPanelCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'empty-panel.css'),
  'utf8',
)

describe('EmptyPanel', () => {
  it('renders a recessed passive-message well without default live-region semantics', () => {
    render(<EmptyPanel>No tables added.</EmptyPanel>)

    const panel = screen.getByText('No tables added.')
    expect(panel).not.toHaveAttribute('role', 'status')
    expect(panel).toHaveClass('ui-empty-panel')
    expect(panel).not.toHaveClass('ui-border--default')
  })

  it('applies passive message typography on the sunken surface', () => {
    render(<EmptyPanel>No grants added.</EmptyPanel>)
    expect(screen.getByText('No grants added.')).toHaveClass('ui-empty-panel')
  })

  it('publishes the default border mix on the semantic block', () => {
    expect(EMPTY_PANEL_CLASS_SPECS[0]?.className).toBe('ui-empty-panel')
    expect(emptyPanelCss).toMatch(
      /\.ui-empty-panel\s*\{[^}]*--mix-border-default[^}]*border-color:\s*var\(--ui-border-color\)/,
    )
  })
})
