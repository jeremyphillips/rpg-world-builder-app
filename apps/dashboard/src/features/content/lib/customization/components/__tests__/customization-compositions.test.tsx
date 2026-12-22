import type { ReactElement } from 'react'
import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { CampaignChangeComparison } from '../campaign-change-comparison'
import { CampaignChangeEntry } from '../campaign-change-entry'
import { CampaignChangesCard } from '../campaign-changes-card'
import { CampaignChangesDrawer } from '../campaign-changes-drawer'
import { ContentCatalogLayerBadge } from '../content-catalog-layer-badge'
import { ResetToSystemDefaultsDialog } from '../reset-to-system-defaults-dialog'
import { CUSTOMIZATION_RESET_BLOCKED_ALERT } from '../../customization-labels'
import {
  favoredEnemyEntry,
  nestedChangedItemEntry,
  rangerChangeCounts,
  rangerDrawerSections,
  sampleResetBlockers,
  wildernessTrainingEntry,
} from './customization-composition-fixtures.lib'

describe('CampaignChangeComparison', () => {
  it('associates column headers with values via dl semantics', () => {
    const { container } = render(
      <CampaignChangeComparison comparison={{ seedText: 'd10', campaignText: 'd12' }} />,
    )

    expect(screen.getByText('System default')).toBeInTheDocument()
    expect(screen.getByText('Campaign version')).toBeInTheDocument()
    expect(screen.getByText('d10')).toHaveAttribute('aria-labelledby')
    expect(screen.getByText('d12')).toHaveAttribute('aria-labelledby')
    expect(container.querySelectorAll('.ui-card--subtle')).toHaveLength(2)
    expect(container.querySelectorAll('.ui-card--subtle > .ui-card__content')).toHaveLength(2)
    // Values must stay inside CardContent (nested dd would HTML-repair them out of the card).
    expect(
      screen.getByText('d10').closest('.ui-card__content')?.closest('.ui-card--subtle'),
    ).toBeTruthy()
    expect(
      screen.getByText('d12').closest('.ui-card__content')?.closest('.ui-card--subtle'),
    ).toBeTruthy()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <CampaignChangeComparison comparison={{ seedText: 'Seed', campaignText: 'Campaign' }} />,
    )
    await expectNoAxeViolations(container)
  })
})

describe('CampaignChangeEntry', () => {
  it('maps entry kinds to badge tones', () => {
    const { rerender } = render(<CampaignChangeEntry entry={wildernessTrainingEntry} />)
    expect(screen.getByText('Added')).toHaveClass('ui-badge--soft-success')

    rerender(<CampaignChangeEntry entry={{ title: 'Removed feat', kind: 'removed' }} />)
    expect(screen.getByText('Removed')).toHaveClass('ui-badge--soft-destructive')

    rerender(<CampaignChangeEntry entry={favoredEnemyEntry} />)
    expect(screen.getByText('Changed')).toHaveClass('ui-badge--soft-neutral')
  })

  it('clamps nested field comparisons at level 2 indentation', () => {
    const { container } = render(<CampaignChangeEntry entry={nestedChangedItemEntry} />)
    expect(container.querySelector('.pl-8')).toBeTruthy()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<CampaignChangeEntry entry={favoredEnemyEntry} />)
    await expectNoAxeViolations(container)
  })
})

function renderDrawer(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('CampaignChangesDrawer', () => {
  const baseProps = {
    open: true,
    onOpenChange: vi.fn(),
    entityName: 'Ranger',
    counts: rangerChangeCounts,
    sections: rangerDrawerSections,
  }

  it('renders a single tabbed section without collapsible controls', () => {
    renderDrawer(<CampaignChangesDrawer {...baseProps} sections={[rangerDrawerSections[0]!]} />)

    expect(screen.queryByRole('button', { name: /Basics/i })).not.toBeInTheDocument()
    expect(screen.getByText('Basics')).toBeInTheDocument()
    expect(screen.getByText('Hit die')).toBeInTheDocument()
  })

  it('expands all sections when the drawer opens and toggles independently', async () => {
    const user = userEvent.setup()
    const { rerender } = renderDrawer(<CampaignChangesDrawer {...baseProps} open={false} />)

    rerender(
      <MemoryRouter>
        <CampaignChangesDrawer {...baseProps} open />
      </MemoryRouter>,
    )

    const basicsTrigger = screen.getByRole('button', { name: /Basics/i })
    const featuresTrigger = screen.getByRole('button', { name: /Features/i })
    expect(basicsTrigger).toHaveAttribute('aria-expanded', 'true')
    expect(featuresTrigger).toHaveAttribute('aria-expanded', 'true')

    await user.click(basicsTrigger)
    expect(basicsTrigger).toHaveAttribute('aria-expanded', 'false')
    expect(featuresTrigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('disables reset when dirty or blocked', () => {
    const { rerender } = renderDrawer(<CampaignChangesDrawer {...baseProps} />)
    expect(screen.getByRole('button', { name: 'Reset to system defaults' })).toBeEnabled()

    rerender(
      <MemoryRouter>
        <CampaignChangesDrawer {...baseProps} hasUnsavedEdits />
      </MemoryRouter>,
    )
    expect(screen.getByRole('button', { name: 'Reset to system defaults' })).toBeDisabled()
    const warning = 'Save or discard your changes before resetting.'
    expect(screen.getByText(warning)).toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <CampaignChangesDrawer {...baseProps} hasUnsavedEdits={false} />
      </MemoryRouter>,
    )
    expect(screen.queryByText(warning)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset to system defaults' })).toBeEnabled()

    rerender(
      <MemoryRouter>
        <CampaignChangesDrawer {...baseProps} resetBlocked resetBlockers={sampleResetBlockers} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('button', { name: 'Reset to system defaults' })).toBeDisabled()
  })

  it('renders reset blockers inline without modal body scrollports inside the alert', () => {
    renderDrawer(
      <CampaignChangesDrawer {...baseProps} resetBlocked resetBlockers={sampleResetBlockers} />,
    )

    const alertTitle = screen.getByText(CUSTOMIZATION_RESET_BLOCKED_ALERT)
    const alert = alertTitle.closest('.ui-alert')
    expect(alert).not.toBeNull()
    expect(
      within(alert as HTMLElement).getByRole('link', { name: 'Aria Windrunner' }),
    ).toBeInTheDocument()
    expect(alert!.querySelector('.scrollbar-slim')).toBeNull()
  })

  it('keeps reset dialog open and shows pending after confirm', async () => {
    const user = userEvent.setup()

    function ResetConfirmPendingHarness() {
      const [resetConfirmPending, setResetConfirmPending] = useState(false)
      const [dialogOpen, setDialogOpen] = useState(false)

      return (
        <CampaignChangesDrawer
          {...baseProps}
          resetDialogOpen={dialogOpen}
          onResetDialogOpenChange={setDialogOpen}
          resetConfirmPending={resetConfirmPending}
          onResetConfirm={() => setResetConfirmPending(true)}
        />
      )
    }

    renderDrawer(<ResetConfirmPendingHarness />)

    await user.click(screen.getByRole('button', { name: 'Reset to system defaults' }))
    const dialog = screen.getByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: /^Reset to system defaults$/ }))

    const pendingDialog = screen.getByRole('alertdialog')
    const confirm = within(pendingDialog).getByRole('button', {
      name: /^Reset to system defaults$/,
    })
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')
  })

  it('uses one ui-card__content region on the in-drawer summary card (no declarative double-wrap)', () => {
    renderDrawer(<CampaignChangesDrawer {...baseProps} />)

    const summary = screen.getByText(/changed value/)
    const summaryCard = summary.closest('.ui-card')
    expect(summaryCard).toHaveClass('ui-card--compact')
    expect(summaryCard?.querySelectorAll('.ui-card__content')).toHaveLength(1)
    expect(summary.closest('.ui-card__content')).toBe(
      summaryCard?.querySelector('.ui-card__content'),
    )
  })

  it('renders post-reset footer with only Close', () => {
    renderDrawer(
      <CampaignChangesDrawer
        {...baseProps}
        sections={[]}
        postResetBlockers={sampleResetBlockers.slice(0, 1)}
      />,
    )

    expect(
      screen.getByText('Some characters still reference options that were removed.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reset to system defaults' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0)
  })

  itAxe('has no axe accessibility violations for the complete drawer', async () => {
    renderDrawer(<CampaignChangesDrawer {...baseProps} />)
    const dialog = screen.getByRole('dialog')
    await expectNoAxeViolations(dialog)
  })
})

describe('ContentCatalogLayerBadge', () => {
  it('composes catalog layer and modification indicator via InlineMetadata inside the badge', () => {
    const { container } = render(
      <ContentCatalogLayerBadge size="sm" catalogLayer="system" modified />,
    )

    const badge = container.querySelector('.ui-badge--sm')
    expect(badge?.querySelector('[data-inline-metadata-separator]')).toHaveTextContent('·')
    expect(badge).toHaveTextContent('System')
    expect(badge).toHaveTextContent('Modified')
    expect(badge?.querySelector('.ui-icon--xs')).toBeInTheDocument()
    expect(badge?.querySelector('.text-style-micro')).toBeInTheDocument()
  })

  it('shows only the catalog layer for an unmodified record', () => {
    const { container } = render(<ContentCatalogLayerBadge catalogLayer="system" />)

    expect(container.querySelector('.ui-badge--md')?.children).toHaveLength(1)
    expect(container).toHaveTextContent(/^System$/)
  })

  itAxe('has no axe accessibility violations when modified', async () => {
    const { container } = render(<ContentCatalogLayerBadge catalogLayer="system" modified />)
    await expectNoAxeViolations(container)
  })
})

describe('CampaignChangesCard', () => {
  it('places Review changes in the title end slot and uses caption for the summary', () => {
    const { container } = render(
      <CampaignChangesCard counts={rangerChangeCounts} onReviewChanges={() => undefined} />,
    )

    const card = container.querySelector('.ui-card')
    expect(card).toHaveClass('ui-card--compact')
    expect(card?.querySelectorAll('.ui-card__content')).toHaveLength(1)
    expect(card?.querySelector('.ui-card__footer')).toBeNull()

    const review = screen.getByRole('button', { name: 'Review changes' })
    expect(review.className).toContain('ui-button--xs')
    expect(review.className).not.toContain('ui-button--sm')
    expect(review.className).not.toContain('ui-button--sm')
    expect(review.closest('.ui-card__header')).toBeTruthy()

    const summary = screen.getByText(/changed value/)
    expect(summary).toHaveClass('text-style-caption')
    expect(summary.closest('.ui-card__content')).toBeTruthy()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <CampaignChangesCard counts={rangerChangeCounts} onReviewChanges={() => undefined} />,
    )
    await expectNoAxeViolations(container)
  })
})

describe('ResetToSystemDefaultsDialog', () => {
  it('disables actions while confirm is pending', () => {
    render(
      <ResetToSystemDefaultsDialog
        open
        onOpenChange={() => undefined}
        name="Ranger"
        confirmPending
        onConfirm={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: /reset to system defaults/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <ResetToSystemDefaultsDialog
        open
        onOpenChange={() => undefined}
        name="Ranger"
        onConfirm={() => undefined}
      />,
    )
    await expectNoAxeViolations(container)
  })
})
