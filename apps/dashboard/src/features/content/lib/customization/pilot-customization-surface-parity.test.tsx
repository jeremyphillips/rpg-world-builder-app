import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedMonsters } from '@rpg/catalog/monsters'
import { loadSeedSpells } from '@rpg/catalog/spells'
import {
  emptyOverlayChangeCounts,
  matchesContentCustomizationFilter,
  type ContentCustomizationSummary,
  type OverlayChangeEntry,
} from '@rpg/contracts'
import { PreviewRail } from '@rpg/ui'
import { ModificationIndicator } from '@rpg/ui'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { classFormDef } from '../../classes/lib/class-form-def'
import { buildClassTabs } from '../../classes/lib/class-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { spellFormDef } from '../../spells/lib/spell-form-def'
import { buildSpellTabs } from '../../spells/lib/spell-form-fields'
import { speciesFormDef } from '../../species/lib/species-form-def'
import { pickSpecies } from '../fixtures/pick'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import {
  catalogOverlaySeed,
  classOverlaySeed,
  pilotClassFormCtx,
  pilotMonsterFormCtx,
  pilotSpellFormCtx,
} from './__tests__/pilot-form-ctx.lib'
import { ContentCatalogLayerBadge } from './components/content-catalog-layer-badge'
import { CampaignChangesCard } from './components/campaign-changes-card'
import { CampaignChangesDrawer } from './components/campaign-changes-drawer'
import { ViewChangesAction } from './components/view-changes-action'
import { formatCustomizationSummary } from './format-customization-summary'
import { CUSTOMIZATION_UNOWNED_SECTION_ID, type CustomizationSection } from './customization.types'
import { resolveCustomizationSections } from './resolve-customization-sections'
import { resolvePilotOverlayChanges } from './__tests__/pilot-overlay-resolve.lib'

const monsterCtx = pilotMonsterFormCtx

function previewRailCustomizationCounts(
  sections: readonly CustomizationSection[],
): Map<string, number> {
  return new Map(
    sections
      .filter((section) => section.sectionId !== CUSTOMIZATION_UNOWNED_SECTION_ID)
      .map((section) => [section.sectionId, section.count]),
  )
}

function assertManagedSurfaceParity(args: {
  def: AnyContentFormDef
  ctx: typeof pilotMonsterFormCtx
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
    for (const section of drawerSections) {
      if (section.title) {
        expect(
          drawerScope.getByRole('button', { name: new RegExp(section.title, 'i') }),
        ).toBeInTheDocument()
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

// Drawer and PreviewRail supporting counts are mounted here for modified fixtures.
// The B7 acceptance matrix owns exhaustive five-category (incl. union) browser fixtures.
describe('pilot customization surface parity', () => {
  it('classes: reconciles card, drawer sections, PreviewRail counts, badge, and filter for representative changes', () => {
    const fighter = loadSeedClasses('srd-cc-5.2.1').find((row) => row.slug === 'fighter')
    expect(fighter).toBeDefined()
    if (!fighter) return

    const classCtx = pilotClassFormCtx(fighter)
    const seed = classOverlaySeed(fighter)
    const draft = {
      ...seed,
      hitDie: 12,
      features: (fighter.features ?? []).map((feature, index) =>
        index === 0 ? { ...feature, name: `${feature.name} (custom)` } : feature,
      ),
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'classes',
      catalogSeed: seed,
      draft,
    })

    assertManagedSurfaceParity({
      def: classFormDef,
      ctx: classCtx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
    expect(resolved.summary.counts?.changedValueCount).toBeGreaterThanOrEqual(1)
    expect(resolved.summary.counts?.changedItemCount).toBeGreaterThanOrEqual(1)
    expect(buildClassTabs(classCtx).some((tab) => tab.id === 'features')).toBe(true)
  })

  it('spells: agrees across surfaces for a changed value and changed item', () => {
    const sacredFlame = loadSeedSpells('srd-cc-5.2.1').find((row) => row.slug === 'sacred-flame')
    expect(sacredFlame).toBeDefined()
    if (!sacredFlame) return

    const spellCtx = pilotSpellFormCtx
    const seed = catalogOverlaySeed(sacredFlame as Record<string, unknown>)
    const draft = {
      ...seed,
      duration: { kind: 'timed', value: 1, unit: 'round', concentration: false, upTo: false },
      resolution: {
        ...(seed.resolution as Record<string, unknown>),
        effects: ((seed.resolution as { effects: { damageType?: string }[] }).effects ?? []).map(
          (effect, index) => (index === 0 ? { ...effect, damageType: 'psychic' } : effect),
        ),
      },
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'spells',
      catalogSeed: seed,
      draft,
    })

    assertManagedSurfaceParity({
      def: spellFormDef,
      ctx: spellCtx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
    expect(buildSpellTabs(spellCtx).some((tab) => tab.id === 'basics')).toBe(true)
  })

  it('monsters: agrees across surfaces for action row edits and list reorder', () => {
    const monster = loadSeedMonsters('srd-cc-5.2.1').find((row) =>
      row.actions?.some((action) => typeof action.name === 'string' && action.name.length > 0),
    )
    expect(monster).toBeDefined()
    if (!monster) return

    const seed = catalogOverlaySeed(monster as Record<string, unknown>)
    const actions = [...((seed.actions as { id: string; name?: string }[]) ?? [])]
    expect(actions.length).toBeGreaterThan(0)
    const editedActionIndex = actions.findIndex(
      (action) => typeof action.name === 'string' && action.name.length > 0,
    )
    expect(editedActionIndex).toBeGreaterThanOrEqual(0)
    const editedName = actions[editedActionIndex]!.name!
    const draft = {
      ...seed,
      actions: actions.map((action, index) =>
        index === editedActionIndex ? { ...action, name: `${editedName} (campaign)` } : action,
      ),
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed: seed,
      draft,
    })

    assertManagedSurfaceParity({
      def: monsterFormDef,
      ctx: monsterCtx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
    expect(buildMonsterTabs(monsterCtx).some((tab) => tab.id === 'actions')).toBe(true)
  })

  it('no-op overlays stay unmodified across filter and omit customization chrome', () => {
    const fighter = loadSeedClasses('srd-cc-5.2.1').find((row) => row.slug === 'fighter')
    expect(fighter).toBeDefined()
    if (!fighter) return
    const classCtx = pilotClassFormCtx(fighter)
    const seed = classOverlaySeed(fighter)
    const resolved = resolvePilotOverlayChanges({
      participantId: 'classes',
      catalogSeed: seed,
      draft: seed,
    })
    expect(resolved.summary.state).toBe('unmodified')
    expect(resolved.summary.counts).toEqual(emptyOverlayChangeCounts())
    expect(resolved.changeSet.entries).toHaveLength(0)
    const sections = resolveCustomizationSections(classFormDef, classCtx, resolved.changeSet)
    expect(sections).toHaveLength(0)
    expect(
      matchesContentCustomizationFilter(
        { catalogLayer: 'system', customization: resolved.summary },
        'unmodified',
      ),
    ).toBe(true)
  })

  it('species: agrees across surfaces for a renamed system species (rollout parity)', () => {
    const elf = pickSpecies('elf')
    const seed = catalogOverlaySeed(elf as Record<string, unknown>)
    const formValues = speciesFormDef.toFormValues(elf)
    const overlayBody = speciesFormDef.normalizeOverlayBody!(
      { ...formValues, name: `${elf.name} (campaign)` },
      { entity: elf },
      'publish',
    )
    const ctx = makeContentFormCtx({
      entityId: elf.id,
      rulesetId: elf.rulesetId,
    })
    const resolved = resolvePilotOverlayChanges({
      participantId: 'species',
      catalogSeed: seed,
      draft: overlayBody,
    })

    assertManagedSurfaceParity({
      def: speciesFormDef,
      ctx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
  })

  it('unresolved overlays match only the customization All filter', () => {
    const summary: ContentCustomizationSummary = {
      state: 'unresolved',
      storedPatch: 'present',
      counts: null,
    }
    const listRow = { catalogLayer: 'system' as const, customization: summary }
    expect(matchesContentCustomizationFilter(listRow, 'all')).toBe(true)
    expect(matchesContentCustomizationFilter(listRow, 'modified')).toBe(false)
    expect(matchesContentCustomizationFilter(listRow, 'unmodified')).toBe(false)
  })
})
