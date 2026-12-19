import {
  matchesContentCustomizationFilter,
  type ContentCustomizationSummary,
  type OverlayChangeEntry,
} from '@rpg/contracts'
import { PreviewRail } from '@rpg/ui'
import { ModificationIndicator } from '@rpg/ui'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect } from 'vitest'

import type { AnyContentFormDef, ContentFormCtx } from '../../forms/registry/content-form-registry'
import { ContentCatalogLayerBadge } from '../components/content-catalog-layer-badge'
import { CampaignChangesCard } from '../components/campaign-changes-card'
import { CampaignChangesDrawer } from '../components/campaign-changes-drawer'
import { ViewChangesAction } from '../components/view-changes-action'
import { formatCustomizationSummary } from '../format-customization-summary'
import { CUSTOMIZATION_UNOWNED_SECTION_ID, type CustomizationSection } from '../customization.types'
import { resolveCustomizationSections } from '../resolve-customization-sections'

function previewRailCustomizationCounts(
  sections: readonly CustomizationSection[],
): Map<string, number> {
  return new Map(
    sections
      .filter((section) => section.sectionId !== CUSTOMIZATION_UNOWNED_SECTION_ID)
      .map((section) => [section.sectionId, section.count]),
  )
}

export function assertManagedSurfaceParity(args: {
  def: AnyContentFormDef
  ctx: ContentFormCtx
  summary: ContentCustomizationSummary
  changeSet: {
    entries: OverlayChangeEntry[]
    diagnostics: { identityConflicts: []; orphanedSeedOverrides: [] }
  }
}) {
  const sections = resolveCustomizationSections(args.def, args.ctx, args.changeSet)
  const ownedSections = sections.filter(
    (section) => section.sectionId !== CUSTOMIZATION_UNOWNED_SECTION_ID,
  )
  expect(sections.some((section) => section.sectionId === CUSTOMIZATION_UNOWNED_SECTION_ID)).toBe(
    false,
  )

  const sectionEntryTotal = ownedSections.reduce((sum, section) => sum + section.count, 0)
  if (args.summary.counts) {
    expect(sectionEntryTotal).toBe(args.summary.counts.totalCount)
    expect(formatCustomizationSummary(args.summary.counts).length).toBeGreaterThan(0)

    render(<CampaignChangesCard counts={args.summary.counts} onReviewChanges={() => {}} />)
    expect(screen.getByText('Campaign changes')).toBeInTheDocument()
    for (const [key, count] of Object.entries(args.summary.counts)) {
      if (key === 'totalCount' || count === 0) continue
      const singular =
        key === 'changedValueCount'
          ? 'changed value'
          : key === 'changedItemCount'
            ? 'changed item'
            : key === 'reorderedListCount'
              ? 'reordered list'
              : key === 'addedItemCount'
                ? 'added item'
                : 'removed item'
      const plural = `${singular}s`
      expect(
        screen.getByText(new RegExp(`${count} .*(${singular}|${plural})`, 'i')),
      ).toBeInTheDocument()
    }
  }

  const railCounts = previewRailCustomizationCounts(sections)
  for (const section of ownedSections) {
    expect(railCounts.get(section.sectionId)).toBe(section.count)
  }

  if (args.summary.state === 'modified' && ownedSections.length > 0 && args.summary.counts) {
    const drawerSections = ownedSections.filter((section) => section.entries.length > 0)
    cleanup()
    const drawerView = render(
      <MemoryRouter>
        <CampaignChangesDrawer
          open
          onOpenChange={() => {}}
          entityName="Pilot fixture"
          counts={args.summary.counts}
          sections={drawerSections}
        />
      </MemoryRouter>,
    )
    const drawer = drawerView.getByRole('dialog')
    const drawerScope = within(drawer)
    const titledDrawerSections = drawerSections.filter((section) => section.title != null)
    const drawerSectionsCollapsible = titledDrawerSections.length > 1
    for (const section of drawerSections) {
      if (section.title) {
        if (drawerSectionsCollapsible) {
          expect(
            drawerScope.getByRole('button', { name: new RegExp(section.title, 'i') }),
          ).toBeInTheDocument()
        } else {
          expect(drawerScope.getByText(section.title)).toBeInTheDocument()
        }
      }
      for (const entry of section.entries.slice(0, 3)) {
        expect(entry.title).not.toMatch(/^undefined\b/)
        expect(drawerScope.getAllByText(entry.title).length).toBeGreaterThanOrEqual(1)
      }
    }

    cleanup()
    const railView = render(
      <PreviewRail>
        <PreviewRail.Sections defaultValue={ownedSections[0]!.sectionId}>
          {ownedSections.map((section) => (
            <PreviewRail.Section
              key={section.sectionId}
              id={section.sectionId}
              label={section.title ?? section.sectionId}
              marker="ready"
              status="Ready"
              supporting={<ModificationIndicator count={section.count} size="sm" />}
            />
          ))}
        </PreviewRail.Sections>
      </PreviewRail>,
    )
    const railScope = within(railView.container)
    for (const section of ownedSections) {
      expect(railScope.getAllByText(`${section.count} modified`).length).toBeGreaterThanOrEqual(1)
    }
  }

  const listRow = { catalogLayer: 'system' as const, customization: args.summary }
  if (args.summary.state === 'modified') {
    expect(matchesContentCustomizationFilter(listRow, 'modified')).toBe(true)
    expect(matchesContentCustomizationFilter(listRow, 'unmodified')).toBe(false)
    render(<ContentCatalogLayerBadge catalogLayer="system" modified />)
    expect(screen.getAllByText('Modified').length).toBeGreaterThan(0)
    render(<ViewChangesAction onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'View Changes' })).toBeInTheDocument()
  } else if (args.summary.state === 'unmodified') {
    expect(matchesContentCustomizationFilter(listRow, 'unmodified')).toBe(true)
    expect(matchesContentCustomizationFilter(listRow, 'modified')).toBe(false)
  } else if (args.summary.state === 'unresolved') {
    expect(matchesContentCustomizationFilter(listRow, 'all')).toBe(true)
    expect(matchesContentCustomizationFilter(listRow, 'modified')).toBe(false)
    expect(matchesContentCustomizationFilter(listRow, 'unmodified')).toBe(false)
  }
}
