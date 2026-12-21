import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { describe, expect, it } from 'vitest'

import type { InlineInactiveStatusProps } from '../inline-inactive-status.client'
import { InlineInactiveStatus } from '../inline-inactive-status.client'

const statusDir = dirname(fileURLToPath(import.meta.url))
const themeCss = readFileSync(join(statusDir, '../../../styles/tokens/tailwind-theme.css'), 'utf8')
const statusLabelCss = readFileSync(join(statusDir, '../inline-inactive-status.css'), 'utf8')
const iconCss = readFileSync(join(statusDir, '../../icon/icon.css'), 'utf8')

function tokenRem(css: string, name: string): number {
  const match = css.match(new RegExp(`${name}:\\s*([\\d.]+)rem`))
  expect(match, name).toBeTruthy()
  return Number(match![1])
}

describe('InlineInactiveStatus', () => {
  it('renders the inactive indicator label', () => {
    render(<InlineInactiveStatus label="Unavailable" />)

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
  })

  it('marks the circle-slash icon decorative', () => {
    const { container } = render(<InlineInactiveStatus label="Unavailable" />)

    const icon = container.querySelector('[data-icon="circle-slash"]')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('emits semantic inactive status label modifiers', () => {
    const { container } = render(<InlineInactiveStatus label="Unavailable" size="xs" />)
    const root = container.firstElementChild

    expect(root).toHaveClass('ui-status-label', 'ui-status-label--inactive', 'ui-status-label--xs')
    expect(container.querySelector('.ui-icon--xs')).toBeInTheDocument()
  })

  it('pairs xs typography with ui-icon--xs and sm with ui-icon--sm', () => {
    const glyphXs = tokenRem(themeCss, '--icon-glyph-xs')
    const glyphSm = tokenRem(themeCss, '--icon-glyph-sm')
    const textFineXs = tokenRem(themeCss, '--text-fine-xs')
    const textXs = tokenRem(themeCss, '--text-xs')

    expect(statusLabelCss).toContain('font-size: var(--text-fine-xs)')
    expect(statusLabelCss).toContain('font-size: var(--text-xs)')
    expect(iconCss).toContain('--icon-size: var(--icon-glyph-xs)')
    expect(iconCss).toContain('--icon-size: var(--icon-glyph-sm)')

    const { container: xsContainer } = render(<InlineInactiveStatus label="Nav" size="xs" />)
    expect(xsContainer.querySelector('.ui-status-label--xs')).toBeInTheDocument()
    expect(xsContainer.querySelector('.ui-icon--xs')).toBeInTheDocument()
    expect(glyphXs).toBe(textFineXs)

    const { container: smContainer } = render(<InlineInactiveStatus label="Editor" size="sm" />)
    expect(smContainer.querySelector('.ui-status-label--sm')).toBeInTheDocument()
    expect(smContainer.querySelector('.ui-icon--sm')).toBeInTheDocument()
    expect(glyphSm).toBe(textXs)
  })

  it('exposes only label and size on the prop surface', () => {
    const allowedKeys: Record<keyof InlineInactiveStatusProps, true> = {
      label: true,
      size: true,
    }
    expect(Object.keys(allowedKeys).sort()).toEqual(['label', 'size'])
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<InlineInactiveStatus label="Unavailable" />)

    await expectNoAxeViolations(container)
  })
})
