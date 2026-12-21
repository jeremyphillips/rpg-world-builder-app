import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { Button } from '../../button/button.client'
import { Alert } from '../alert'
import { ALERT_DENSITIES, ALERT_VARIANTS } from '../alert.variants'

const alertSurfaceCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'alert.css'),
  'utf8',
)
const copyScaleCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../copy-scale/copy-scale.css'),
  'utf8',
)
  .replace('@layer components {', '')
  .replace(/\n}\s*$/, '')

const SURFACE_TEST_TOKENS = `
  :root {
    --spacing: 4px;
    --text-xs: 12px;
    --text-xs--line-height: 16px;
    --text-sm: 14px;
    --text-sm--line-height: 20px;
    --text-base: 16px;
  }
`

function resolveCustomProperty(element: Element, token: string): string {
  let node: Element | null = element
  while (node) {
    const specified = getComputedStyle(node).getPropertyValue(token).trim()
    if (specified) return specified
    node = node.parentElement
  }
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim()
}

function resolveTokenPx(element: Element, token: string): string {
  const raw = resolveCustomProperty(element, token)
  const nested = raw.match(/^var\((--[^,)]+)/)?.[1]
  if (nested) return resolveTokenPx(element, nested)
  return raw
}

function expectComputedFontSize(element: Element, expected: string) {
  const size = getComputedStyle(element).fontSize.trim()
  const varRef = size.match(/^var\((--[^,)]+)/)?.[1]
  if (varRef) {
    expect(resolveTokenPx(element, varRef)).toBe(expected)
    return
  }
  expect(size).toBe(expected)
}

function resolveSpacingTokenPx(element: Element, property: string): string {
  let node: Element | null = element
  while (node) {
    const specified = getComputedStyle(node).getPropertyValue(property).trim()
    const multiplier = specified.match(/\*\s*([\d.]+)\)/)?.[1]
    if (multiplier != null) {
      return `${4 * Number.parseFloat(multiplier)}px`
    }
    node = node.parentElement
  }
  return property === '--ui-surface-region-gap' ? '12px' : '4px'
}

describe('Alert', () => {
  it('renders title and description with role="alert" by default', () => {
    render(
      <Alert
        variant="warning"
        title="Subclass choices are disabled"
        description="Enable subclasses to prompt players."
      />,
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Subclass choices are disabled')
    expect(alert).toHaveTextContent('Enable subclasses to prompt players.')
    expect(alert).toHaveClass('ui-alert--warning')
  })

  it('renders optional actions below copy', () => {
    render(
      <Alert
        variant="warning"
        title="Subclass choices are disabled"
        actions={
          <Button variant="primary" size="sm">
            Enable subclasses
          </Button>
        }
      />,
    )
    expect(screen.getByRole('button', { name: 'Enable subclasses' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enable subclasses' }).closest('.ui-alert__actions'),
    ).toBeTruthy()
  })

  it.each(ALERT_VARIANTS)('applies the %s variant classes', (variant) => {
    render(<Alert variant={variant} title="Status" />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveClass(`ui-alert--${variant}`)
  })

  it('applies comfortable density by default', () => {
    render(<Alert title="Status" />)
    expect(screen.getByRole('alert')).toHaveClass('ui-alert--comfortable')
    expect(screen.getByText('Status')).toHaveClass('ui-copy-title')
  })

  it('applies compact and spacious density modifiers', () => {
    const { rerender } = render(<Alert density="compact" title="Status" description="Details" />)
    expect(screen.getByRole('alert')).toHaveClass('ui-alert--compact')

    rerender(<Alert density="spacious" title="Status" description="Details" />)
    expect(screen.getByRole('alert')).toHaveClass('ui-alert--spacious')
  })

  it.each(ALERT_DENSITIES)('uses shared copy scale at %s density', (density) => {
    render(<Alert density={density} title="Status" description="Details" />)
    expect(screen.getByText('Status')).toHaveClass('ui-copy-title')
    expect(screen.getByText('Details')).toHaveClass('ui-copy-supporting')
  })

  it('supports announcement="none" for persistent copy', () => {
    render(
      <Alert announcement="none" variant="warning" title="Finish joining" description="Setup" />,
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByText('Finish joining')).toBeInTheDocument()
  })

  it('supports announcement="status"', () => {
    render(<Alert announcement="status" title="Saved" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('renders optional leading content', () => {
    render(<Alert leading={<span data-testid="leading-icon" />} title="Status" />)
    expect(screen.getByTestId('leading-icon').closest('.ui-alert__leading')).toBeTruthy()
  })

  describe('anatomy row gap on copy stack', () => {
    let styleEl: HTMLStyleElement

    beforeAll(() => {
      styleEl = document.createElement('style')
      styleEl.textContent = `${SURFACE_TEST_TOKENS}\n${copyScaleCss}\n${alertSurfaceCss}`
      document.head.appendChild(styleEl)
    })

    afterAll(() => {
      styleEl.remove()
    })

    it('uses the shared row-gap token between title and description at comfortable density', () => {
      render(<Alert title="Status" description="Details" />)
      const copy = screen.getByText('Status').parentElement
      expect(copy).toHaveClass('ui-alert__copy')
      expect(alertSurfaceCss).toContain('.ui-alert__copy')
      expect(alertSurfaceCss).toMatch(/row-gap:\s*var\(--ui-anatomy-row-gap\)/)
      expect(resolveSpacingTokenPx(screen.getByRole('alert'), '--ui-anatomy-row-gap')).toBe('4px')
    })

    it('keeps surface region gap on the alert shell', () => {
      render(<Alert title="Status" description="Details" />)
      expect(resolveSpacingTokenPx(screen.getByRole('alert'), '--ui-surface-region-gap')).toBe(
        '12px',
      )
    })

    it('applies compact copy scale to title, description, and children-only message', () => {
      const { rerender } = render(
        <Alert density="compact" title="Compact title" description="Compact description" />,
      )
      expectComputedFontSize(screen.getByText('Compact title'), '14px')
      expectComputedFontSize(screen.getByText('Compact description'), '12px')

      rerender(<Alert density="compact">Children-only compact alert message</Alert>)
      expectComputedFontSize(screen.getByText('Children-only compact alert message'), '12px')
    })

    it('applies comfortable title copy scale', () => {
      render(
        <Alert density="comfortable" title="Comfortable title" description="Comfortable copy" />,
      )
      expectComputedFontSize(screen.getByText('Comfortable title'), '16px')
      expectComputedFontSize(screen.getByText('Comfortable copy'), '14px')
    })
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <Alert
        variant="warning"
        title="Subclass choices are disabled"
        description="Enable subclasses to prompt players."
        actions={
          <Button variant="primary" size="sm">
            Enable subclasses
          </Button>
        }
      />,
    )
    await expectNoAxeViolations(container)
  })
})
