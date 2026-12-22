import { loadSeedClasses } from '@rpg/catalog/classes'
import { getMonsterBySlug, loadSeedMonsters } from '@rpg/catalog/monsters'
import { loadSeedSpells } from '@rpg/catalog/spells'
import {
  emptyOverlayChangeCounts,
  matchesContentCustomizationFilter,
  type ContentCustomizationSummary,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { classFormDef } from '../../classes/lib/class-form-def'
import { buildClassTabs } from '../../classes/lib/class-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { spellFormDef } from '../../spells/lib/spell-form-def'
import { buildSpellTabs } from '../../spells/lib/spell-form-fields'
import { speciesFormDef } from '../../species/lib/species-form-def'
import type { SpeciesFormValues } from '../../species/lib/species-form-fields'
import { pickSpecies } from '../fixtures/pick'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import {
  catalogOverlaySeed,
  classOverlaySeed,
  pilotClassFormCtx,
  pilotMonsterFormCtx,
  pilotSpellFormCtx,
} from './__tests__/pilot-form-ctx.lib'
import { resolveCustomizationSections } from './resolve-customization-sections'
import {
  B8_MONSTER_RULESET_ID,
  excludeLichDeathlyTeleportDraft,
  excludeSkeletonShortswordDraft,
} from './__tests__/b8-monster-availability-fixtures.lib'
import { assertManagedSurfaceParity } from './__tests__/pilot-customization-surface-parity.lib'
import { resolvePilotOverlayChanges } from './__tests__/pilot-overlay-resolve.lib'

const monsterCtx = pilotMonsterFormCtx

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

  it('monsters (skeleton): one availability exclusion agrees across managed surfaces', () => {
    const catalog = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'skeleton')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const draft = excludeSkeletonShortswordDraft(catalogSeed)
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })

    assertManagedSurfaceParity({
      def: monsterFormDef,
      ctx: monsterCtx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
    expect(resolved.summary.counts?.changedItemCount).toBe(1)
    expect(resolved.summary.counts?.totalCount).toBe(1)
  })

  it('monsters (lich): one legendary availability exclusion agrees across managed surfaces', () => {
    const catalog = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'lich')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const draft = excludeLichDeathlyTeleportDraft(catalogSeed)
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })

    assertManagedSurfaceParity({
      def: monsterFormDef,
      ctx: monsterCtx,
      summary: resolved.summary,
      changeSet: resolved.changeSet,
    })
    expect(resolved.summary.counts?.changedItemCount).toBe(1)
    expect(resolved.summary.counts?.totalCount).toBe(1)
  })

  it('unresolved overlays match only the customization All filter', () => {
    const summary: ContentCustomizationSummary = {
      state: 'unresolved',
      storedPatch: 'present',
      hasDiagnostics: false,
      counts: null,
      overlayVersion: null,
    }
    const listRow = { catalogLayer: 'system' as const, customization: summary }
    expect(matchesContentCustomizationFilter(listRow, 'all')).toBe(true)
    expect(matchesContentCustomizationFilter(listRow, 'modified')).toBe(false)
    expect(matchesContentCustomizationFilter(listRow, 'unmodified')).toBe(false)
  })
})
