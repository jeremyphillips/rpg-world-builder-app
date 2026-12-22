import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { CampaignChangeEntry } from './components/campaign-change-entry'
import { CampaignChangesDrawer } from './components/campaign-changes-drawer'
import { pickSpecies } from '../fixtures/pick'
import { speciesFormDef } from '../../species/lib/species-form-def'
import type { SpeciesFormValues } from '../../species/lib/species-form-fields'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import {
  emptyValueEntry,
  longListEntry,
  nestedChangedItemEntry,
  rangerChangeCounts,
  rangerDrawerSections,
  referenceListEntry,
  richTextEntry,
  unionReplacementEntry,
} from './components/__tests__/customization-composition-fixtures.lib'
import { describeCustomizationEntryWithFields } from './describe-customization-entry'
import {
  emptyValueEntry as emptyValueChangeEntry,
  longListEntry as longListChangeEntry,
  referenceListEntry as referenceListChangeEntry,
  richTextEntry as richTextChangeEntry,
  tablessValueFields,
  unionRowEntry,
} from './__tests__/customization-fixtures.lib'
import { resolveCustomizationSections } from './resolve-customization-sections'
import { resolvePilotOverlayChanges } from './__tests__/pilot-overlay-resolve.lib'
import { catalogOverlaySeed } from './__tests__/pilot-form-ctx.lib'
import { formatCustomizationSummary } from './format-customization-summary'
import { CUSTOMIZATION_UNOWNED_SECTION_ID } from './customization.types'

const m8PresentationEntries = [
  nestedChangedItemEntry,
  unionReplacementEntry,
  emptyValueEntry,
  referenceListEntry,
  longListEntry,
  richTextEntry,
]

describe('customization acceptance matrix', () => {
  describe('five-category fixtures (B5-PARITY-02)', () => {
    it('keeps the authoritative five-category fixture aligned across card and drawer sections', () => {
      const sectionEntryTotal = rangerDrawerSections.reduce(
        (sum, section) => sum + section.count,
        0,
      )
      expect(sectionEntryTotal).toBe(rangerChangeCounts.totalCount)
      expect(formatCustomizationSummary(rangerChangeCounts)).toBe(
        '2 changed values · 1 changed item · 1 reordered list · 1 added item · 1 removed item',
      )
      const categoryKeys = [
        'changedValueCount',
        'changedItemCount',
        'reorderedListCount',
        'addedItemCount',
        'removedItemCount',
      ] as const
      for (const key of categoryKeys) {
        expect(rangerChangeCounts[key]).toBeGreaterThan(0)
      }
    })

    it('renders the ranger drawer mock with all five summary categories (M6)', () => {
      render(
        <MemoryRouter>
          <CampaignChangesDrawer
            open
            onOpenChange={() => {}}
            entityName="Ranger"
            counts={rangerChangeCounts}
            sections={rangerDrawerSections}
          />
        </MemoryRouter>,
      )

      const dialog = screen.getByRole('dialog')
      const scope = within(dialog)
      expect(scope.getByText(formatCustomizationSummary(rangerChangeCounts))).toBeInTheDocument()
      expect(scope.getByText('Added')).toBeInTheDocument()
      expect(scope.getByText('Removed')).toBeInTheDocument()
      expect(scope.getAllByText('Changed').length).toBeGreaterThanOrEqual(3)
      expect(scope.getAllByText('System default').length).toBeGreaterThan(0)
      expect(scope.getAllByText('Campaign version').length).toBeGreaterThan(0)
    })
  })

  describe('M8 presentation patterns', () => {
    it('describes union replacement with discriminator-first field comparisons', () => {
      const described = describeCustomizationEntryWithFields({
        fields: tablessValueFields,
        entry: unionRowEntry,
      })
      expect(described.fieldComparisons?.[0]?.fieldLabel).toBe('Type')
      render(<CampaignChangeEntry entry={unionReplacementEntry} />)
      expect(screen.getByText('Attack bonus')).toBeInTheDocument()
    })

    it.each([
      ['empty value', emptyValueChangeEntry],
      ['reference list', referenceListChangeEntry],
      ['long list', longListChangeEntry],
      ['rich text', richTextChangeEntry],
    ] as const)('describes %s entries without raw paths', (_label, entry) => {
      const described = describeCustomizationEntryWithFields({
        fields: tablessValueFields,
        entry,
      })
      expect(described.title).not.toMatch(/[.#]/)
      expect(JSON.stringify(described)).not.toContain(entry.path)
    })

    it('renders every M8 composition fixture entry kind in the drawer stack', () => {
      render(
        <MemoryRouter>
          <div>
            {m8PresentationEntries.map((entry) => (
              <CampaignChangeEntry key={entry.title + entry.kind} entry={entry} />
            ))}
          </div>
        </MemoryRouter>,
      )

      for (const entry of m8PresentationEntries) {
        expect(screen.getAllByText(entry.title).length).toBeGreaterThanOrEqual(1)
      }
    })
  })

  describe('rollout species surface parity (B6-GAP-01)', () => {
    it('reconciles species overlays across customization sections', () => {
      const elf = pickSpecies('elf')
      const ctx = makeContentFormCtx({
        entityId: elf.id,
        rulesetId: elf.rulesetId,
      })
      const seed = catalogOverlaySeed(elf as Record<string, unknown>)
      const formValues = speciesFormDef.toFormValues(elf)
      const overlayBody = speciesFormDef.normalizeOverlayBody!(
        {
          ...formValues,
          name: `${elf.name} (campaign)`,
          creatureType: formValues.creatureType ?? elf.creatureType,
          sizes: formValues.sizes ?? [],
          movement: formValues.movement ?? [],
        } as SpeciesFormValues,
        { entity: elf },
        'publish',
      )

      const resolved = resolvePilotOverlayChanges({
        participantId: 'species',
        catalogSeed: seed,
        draft: overlayBody,
      })
      expect(resolved.summary.state).toBe('modified')
      const sections = resolveCustomizationSections(speciesFormDef, ctx, resolved.changeSet)
      expect(sections.some((s) => s.sectionId === CUSTOMIZATION_UNOWNED_SECTION_ID)).toBe(false)
      if (resolved.summary.counts) {
        const ownedTotal = sections
          .filter((s) => s.sectionId !== CUSTOMIZATION_UNOWNED_SECTION_ID)
          .reduce((sum, s) => sum + s.count, 0)
        expect(ownedTotal).toBe(resolved.summary.counts.totalCount)
      }
    })
  })
})
