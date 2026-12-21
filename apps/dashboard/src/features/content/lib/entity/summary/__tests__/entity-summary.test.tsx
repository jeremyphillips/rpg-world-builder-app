import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { EntityRowInlineDensityProvider, type ContentCardDensity } from '@rpg/ui'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  EntitySummaryDescription,
  EntitySummaryHeading,
  EntitySummaryStatus,
  EntitySummarySupportingMetadata,
} from '../entity-summary'
import { EntitySummaryStatusItemView } from '../entity-summary-status'

describe('EntitySummaryHeading', () => {
  it('keeps classification immediately adjacent for short titles', () => {
    render(<EntitySummaryHeading density="compact" heading="Fire Bolt" classification="Spell" />)

    const name = screen.getByText('Fire Bolt')
    const classification = screen.getByText('Spell')
    const mixedHeadingRow = name.parentElement?.parentElement as HTMLElement

    expect(name.className).not.toMatch(/\bflex-1\b/)
    expect(classification.className).toMatch(/\bshrink-0\b/)
    expect(
      mixedHeadingRow.querySelector('[data-inline-metadata-separator]')?.textContent,
    ).toContain('·')
    expect(mixedHeadingRow).toHaveTextContent('Fire Bolt · Spell')
  })

  it('sizes compact classification and title-line end text below the title', () => {
    render(
      <EntitySummaryHeading
        density="compact"
        heading="Fire Bolt"
        classification="Spell"
        headingEndValue={3}
      />,
    )

    expect(screen.getByText('Fire Bolt')).toHaveClass('ui-identity-row__title')
    expect(screen.getByText('Spell')).toHaveClass('ui-identity-row__classification')
    const endValue = screen.getByText('3')
    expect(endValue).toHaveClass('tabular-nums', 'text-style-caption')
    expect(endValue).not.toHaveClass('text-sm')
  })

  it('fills the content cell so the heading end value sits at the column end', () => {
    const { container } = render(
      <EntitySummaryHeading
        density="comfortable"
        heading="Fire Bolt"
        classification="Spell"
        headingEndValue={3}
      />,
    )

    expect(container.firstElementChild).toHaveClass('min-w-0', 'flex-1')
    expect(screen.getByText('3')).toHaveClass('tabular-nums')
  })

  it('truncates long titles in a narrow content column without percentage caps', () => {
    const { container } = render(
      <div className="w-32">
        <EntitySummaryHeading
          density="comfortable"
          heading="Very Long Spell Name That Eventually Truncates"
          classification="Spell"
        />
      </div>,
    )

    const name = screen.getByText('Very Long Spell Name That Eventually Truncates')
    expect(name).toHaveClass('truncate')
    expect(name.className).not.toMatch(/\bflex-1\b/)
    expect(screen.getByText('Spell')).toBeInTheDocument()
    expect(container.querySelector('[class*="max-w-"]')).toBeNull()
  })

  it('selects typography by density only — no band or alignment wrappers', () => {
    const { container } = render(<EntitySummaryHeading density="compact" heading="Amulet" />)

    expect(container.querySelector('[class*="min-h-control-action-compact"]')).toBeNull()
    expect(container.querySelector('[data-entity-summary-band]')).toBeNull()
  })

  it('wraps headingHref around the title only when headingInline is set', () => {
    render(
      <MemoryRouter>
        <EntitySummaryHeading
          density="compact"
          heading="Longsword"
          headingHref="/items/longsword"
          headingInline={<button type="button">toggle</button>}
        />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Longsword' })
    expect(link).toHaveAttribute('href', '/items/longsword')
    expect(link).toHaveClass('ui-identity-row__title')
    expect(link).not.toContainElement(screen.getByRole('button', { name: 'toggle' }))
  })
})

describe('EntitySummarySupportingMetadata', () => {
  it('wraps every segment so a later to-hit fact stays visible', () => {
    render(
      <EntitySummarySupportingMetadata
        density="compact"
        segments={['1d8+3 slashing', '+5 to hit']}
      />,
    )

    expect(screen.getByText(/\+5 to hit/)).toBeInTheDocument()
    const line = screen.getByText(/1d8\+3 slashing/).closest('div')
    expect(line).toHaveClass('ui-identity-row__supporting--wrap')
    expect(line).not.toHaveClass('ui-identity-row__supporting--truncate')
  })
})

describe('EntitySummaryDescription', () => {
  it('uses the shared supporting class; size comes from the copy variables', () => {
    render(
      <>
        <EntitySummaryDescription density="compact">Compact copy</EntitySummaryDescription>
        <EntitySummaryDescription density="comfortable">Comfortable copy</EntitySummaryDescription>
      </>,
    )

    expect(screen.getByText('Compact copy')).toHaveClass(
      'ui-identity-row__supporting',
      'ui-identity-row__supporting--truncate',
    )
    expect(screen.getByText('Comfortable copy')).toHaveClass(
      'ui-identity-row__supporting',
      'ui-identity-row__supporting--truncate',
    )
  })
})

describe('EntitySummaryStatus', () => {
  it('renders compact status badges at sm density without its own top offset', () => {
    const { container } = render(
      <EntitySummaryStatus
        density="compact"
        items={[{ kind: 'badge', label: 'Spellcasting focus', appearance: 'soft' }]}
      />,
    )

    const statusRow = container.querySelector('[data-entity-summary-status-row]')
    expect(statusRow).not.toHaveClass('mt-1')
    expect(screen.getByText('Spellcasting focus')).toHaveClass('ui-badge--sm')
  })

  it('renders comfortable status badges at sm density', () => {
    render(
      <EntitySummaryStatus
        density="comfortable"
        items={[{ kind: 'badge', label: 'Equipped', tone: 'success' }]}
      />,
    )

    expect(screen.getByText('Equipped')).toHaveClass('ui-badge--sm')
  })

  it('renders spacious status badges at md density', () => {
    render(
      <EntitySummaryStatus
        density="spacious"
        items={[{ kind: 'badge', label: 'Member', tone: 'neutral' }]}
      />,
    )

    expect(screen.getByText('Member')).toHaveClass('ui-badge--md')
    expect(screen.getByText('Member')).not.toHaveClass('ui-badge--sm')
  })

  it('defaults to the wrapped cluster without separators', () => {
    const { container } = render(
      <EntitySummaryStatus
        density="compact"
        items={[
          { kind: 'badge', label: 'Cannot afford', tone: 'destructive' },
          { kind: 'text', label: 'Required by class' },
        ]}
      />,
    )

    expect(container.querySelector('[data-entity-summary-status-row]')).not.toBeNull()
    expect(container.querySelector('[data-inline-metadata-separator]')).toBeNull()
    expect(screen.getByText('Required by class').tagName).toBe('DIV')
  })

  describe('metadata composition', () => {
    const items = [
      { kind: 'badge', label: 'Cannot afford', tone: 'destructive', appearance: 'soft' },
      { kind: 'text', variant: 'guidance', label: 'Required by class', title: 'Wizard class' },
      { kind: 'text', variant: 'guidance', label: 'Included in package option' },
    ] as const

    it('joins badge group and guidance text with aria-hidden separators', () => {
      const { container } = render(
        <EntitySummaryStatus density="compact" composition="metadata" items={items} />,
      )

      const separators = container.querySelectorAll('[data-inline-metadata-separator]')
      expect(separators).toHaveLength(2)
      for (const separator of separators) {
        expect(separator).toHaveAttribute('aria-hidden', 'true')
      }
      expect(container.querySelector('[data-entity-summary-status-row]')).toBeNull()
    })

    it('renders guidance text as an inline non-truncating span with its title', () => {
      render(<EntitySummaryStatus density="compact" composition="metadata" items={items} />)

      const guidance = screen.getByText('Required by class')
      expect(guidance.tagName).toBe('SPAN')
      expect(guidance).toHaveClass('text-style-caption', 'text-foreground')
      expect(guidance).not.toHaveClass('truncate')
      expect(guidance).toHaveAttribute('title', 'Wizard class')
    })

    it('renders a single item without a separator', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="comfortable"
          composition="metadata"
          items={[{ kind: 'badge', label: 'Not proficient', tone: 'warning' }]}
        />,
      )

      expect(container.querySelector('[data-inline-metadata-separator]')).toBeNull()
      expect(screen.getByText('Not proficient')).toBeInTheDocument()
    })

    it('keeps multiple badges in one group without separators', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'badge', label: 'Cannot afford', tone: 'destructive' },
            { kind: 'badge', label: 'Not proficient', tone: 'warning' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(0)
      expect(container.querySelectorAll('[data-entity-summary-status]')).toHaveLength(1)
      expect(container.querySelector('[data-entity-summary-status] button')).toBeNull()
    })

    it('renders equipped and magical badges with one separator before metadata text', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'badge', label: 'Equipped', tone: 'success' },
            { kind: 'badge', label: 'Magical', tone: 'neutral', appearance: 'soft' },
            { kind: 'text', variant: 'muted', label: 'Returning · +1 adjustment' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
      expect(container).toHaveTextContent('Equipped')
      expect(container).toHaveTextContent('Magical')
      expect(container).toHaveTextContent('Returning · +1 adjustment')
    })

    it('separates consecutive text items', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'text', variant: 'muted', label: 'Returning' },
            { kind: 'text', variant: 'muted', label: '+1 adjustment' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
    })

    it('preserves badge, text, badge order without merging separated badges', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'badge', label: 'Equipped', tone: 'success' },
            { kind: 'text', variant: 'muted', label: 'Returning' },
            { kind: 'badge', label: 'Magical', tone: 'neutral' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(2)
      const statusHosts = container.querySelectorAll('[data-entity-summary-status]')
      expect(statusHosts).toHaveLength(3)
    })

    it('renders warning text after badges with a separator', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'badge', label: 'Magical', tone: 'neutral' },
            { kind: 'text', variant: 'warning', label: 'Unknown property' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
      expect(screen.getByText('Unknown property')).toHaveClass('text-warning')
    })

    it('renders validation error after a badge group', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          items={[
            { kind: 'badge', label: 'Equipped', tone: 'success' },
            { kind: 'validationError' },
          ]}
        />,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
      expect(screen.getByText('Has validation errors')).toHaveClass('sr-only')
    })

    it('renders nothing when status is empty', () => {
      const { container } = render(
        <EntitySummaryStatus density="compact" composition="metadata" items={[]} />,
      )

      expect(container.querySelector('[data-inline-metadata-separator]')).toBeNull()
      expect(container.textContent).toBe('')
    })

    it('wraps mixed metadata in a narrow container without separators between badges', () => {
      const { container } = render(
        <div className="w-48">
          <EntitySummaryStatus
            density="compact"
            composition="metadata"
            items={[
              { kind: 'badge', label: 'Equipped', tone: 'success' },
              { kind: 'badge', label: 'Magical', tone: 'neutral' },
              { kind: 'text', variant: 'muted', label: 'Returning · +1 adjustment' },
            ]}
          />
        </div>,
      )

      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(1)
    })

    itAxe('has no axe violations', async () => {
      const { container } = render(
        <EntitySummaryStatus density="compact" composition="metadata" items={items} />,
      )
      await expectNoAxeViolations(container)
    })
  })

  describe('provenance', () => {
    const provenance = [
      { kind: 'text', label: 'Package ×2' },
      {
        kind: 'action',
        key: 'release:uncommon',
        label: 'Release one',
        ariaLabel: 'Release one Uncommon choice',
        onAction: () => undefined,
      },
    ] as const

    it('renders the provenance group before the status group on one line', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          provenance={provenance}
          items={[{ kind: 'badge', label: 'Not proficient', tone: 'warning' }]}
        />,
      )

      const segments = [...container.querySelectorAll('[data-entity-summary-provenance]')]
      expect(segments.map((segment) => segment.textContent)).toEqual(['Package ×2', 'Release one'])
      expect(segments[0]?.firstElementChild).toHaveClass('text-foreground')
      expect(segments[1]?.querySelector('button')).toHaveClass('ui-button--text')
      expect(segments[1]?.querySelector('button')).not.toHaveClass(
        'text-action-standalone',
        'text-action-inline',
      )
      expect(container.querySelectorAll('[data-inline-metadata-separator]')).toHaveLength(2)
      expect(
        segments[0]!.compareDocumentPosition(
          container.querySelector('[data-entity-summary-status]')!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })

    it('keeps inline actions out of the status group', () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          provenance={provenance}
          items={[{ kind: 'badge', label: 'Not proficient', tone: 'warning' }]}
        />,
      )

      expect(container.querySelector('[data-entity-summary-status] button')).toBeNull()
      expect(container.querySelector('[data-entity-summary-provenance] button')).not.toBeNull()
    })

    it('uses the metadata line even when composition defaults to cluster', () => {
      const { container } = render(
        <EntitySummaryStatus density="compact" items={[]} provenance={provenance} />,
      )

      expect(container.querySelector('[data-entity-summary-status-row]')).toBeNull()
      expect(screen.getByRole('button', { name: 'Release one Uncommon choice' })).toBeEnabled()
    })

    itAxe('has no axe violations', async () => {
      const { container } = render(
        <EntitySummaryStatus
          density="compact"
          composition="metadata"
          provenance={provenance}
          items={[{ kind: 'badge', label: 'Not proficient', tone: 'warning' }]}
        />,
      )
      await expectNoAxeViolations(container)
    })
  })
})

const BADGE_GLYPH_CSS = `
  :root {
    --icon-glyph-xs: 10px;
    --icon-glyph-sm: 12px;
  }
  .ui-badge--sm { --icon-size: var(--icon-glyph-xs); }
  .ui-badge--md { --icon-size: var(--icon-glyph-sm); }
  .ui-icon { width: var(--icon-size); height: var(--icon-size); }
`

function installBadgeGlyphStyles(): HTMLStyleElement {
  const style = document.createElement('style')
  style.setAttribute('data-test', 'status-badge-glyph')
  style.textContent = BADGE_GLYPH_CSS
  document.head.appendChild(style)
  return style
}

function px(value: string): number {
  return Number.parseFloat(value)
}

/** jsdom keeps `width: var(--icon-size)` specified. Resolve that variable to the root glyph token. */
function resolvedGlyphPx(badge: Element, glyph: Element): number {
  expect(getComputedStyle(glyph).width).toBe('var(--icon-size)')
  expect(getComputedStyle(glyph).height).toBe('var(--icon-size)')
  const iconSize = getComputedStyle(badge).getPropertyValue('--icon-size').trim()
  const token = iconSize.match(/^var\((--[\w-]+)\)$/)?.[1]
  expect(token, iconSize).toBeTruthy()
  return px(getComputedStyle(document.documentElement).getPropertyValue(token!).trim())
}

describe('EntitySummaryStatusItemView badge density', () => {
  afterEach(() => {
    document.querySelector('[data-test="status-badge-glyph"]')?.remove()
  })

  it.each([
    { density: 'compact' as const, badgeClass: 'ui-badge--sm', glyphPx: 10 },
    { density: 'comfortable' as const, badgeClass: 'ui-badge--sm', glyphPx: 10 },
    { density: 'spacious' as const, badgeClass: 'ui-badge--md', glyphPx: 12 },
  ])('sizes $density from the view prop', ({ density, badgeClass, glyphPx }) => {
    installBadgeGlyphStyles()
    render(
      <EntitySummaryStatusItemView
        density={density}
        item={{ kind: 'badge', label: 'Unavailable', tone: 'warning', leadingIcon: 'warning' }}
      />,
    )

    const badge = screen.getByText('Unavailable')
    expect(badge).toHaveClass(badgeClass)
    const glyph = badge.querySelector('svg')
    expect(glyph).toHaveClass('ui-icon--owner')
    expect(resolvedGlyphPx(badge, glyph!)).toBe(glyphPx)
  })

  it('defaults omitted density to comfortable', () => {
    installBadgeGlyphStyles()
    render(
      <EntitySummaryStatusItemView
        item={{ kind: 'badge', label: 'Unavailable', leadingIcon: 'check' }}
      />,
    )

    const badge = screen.getByText('Unavailable')
    expect(badge).toHaveClass('ui-badge--sm')
    expect(resolvedGlyphPx(badge, badge.querySelector('svg')!)).toBe(10)
  })

  it('keeps an ancestor provider from overriding the view density', () => {
    render(
      <EntityRowInlineDensityProvider density="spacious">
        <EntitySummaryStatusItemView
          density="compact"
          item={{ kind: 'badge', label: 'Unavailable' }}
        />
      </EntityRowInlineDensityProvider>,
    )

    expect(screen.getByText('Unavailable')).toHaveClass('ui-badge--sm')
    expect(screen.getByText('Unavailable')).not.toHaveClass('ui-badge--md')
  })

  it('passes EntitySummaryStatus density through to the badge', () => {
    render(
      <EntitySummaryStatus
        density={'spacious' satisfies ContentCardDensity}
        items={[{ kind: 'badge', label: 'Outer' }]}
      />,
    )

    expect(screen.getByText('Outer')).toHaveClass('ui-badge--md')
  })

  it('renders text, inactive, and validation status without a badge', () => {
    render(
      <>
        <EntitySummaryStatusItemView item={{ kind: 'text', label: 'Capacity full' }} />
        <EntitySummaryStatusItemView item={{ kind: 'inactive', label: 'Inactive' }} />
        <EntitySummaryStatusItemView item={{ kind: 'validationError' }} />
      </>,
    )

    expect(screen.getByText('Capacity full')).not.toHaveClass('ui-badge')
    expect(screen.getByText('Inactive').closest('.ui-badge')).toBeNull()
    expect(screen.getByText('Has validation errors')).toBeInTheDocument()
    expect(screen.queryByText('Has validation errors')?.closest('.ui-badge')).toBeNull()
  })
})
