import { getMonsterBySlug } from '@rpg/catalog/monsters'
import {
  buildOverlayChangeSetIdentityContext,
  createCollectingSink,
  overlayPolicyForParticipant,
  walkOverlayChanges,
} from '@rpg/contracts'
import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'
import { describe, expect, it } from 'vitest'

import { makeEquipment } from '@/test/fixtures/factories'

import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { pilotMonsterFormCtx } from './__tests__/pilot-form-ctx.lib'
import { resolvePilotOverlayChanges } from './__tests__/pilot-overlay-resolve.lib'
import { catalogOverlaySeed } from './__tests__/pilot-form-ctx.lib'
import { describeCustomizationEntryWithFields } from './describe-customization-entry'
import { resolveCustomizationSections } from './resolve-customization-sections'
const RULESET_ID = 'srd-cc-5.2.1'

const minimalMonsterTraitSeed = {
  name: 'Trait monster',
  sizes: ['medium'],
  creatureType: 'humanoid',
  alignment: 'n',
  abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  armorClass: {},
  hitPoints: { kind: 'hit-dice', count: 1 },
  movement: { walk: 30 },
  senses: [],
  communication: {},
  challengeRating: '0',
  proficiencies: { savingThrows: [], skills: [], languages: [], weapons: [] },
  defenses: {
    vulnerabilities: [],
    resistances: [],
    immunities: [],
    conditionImmunities: [],
  },
  traits: [{ id: 'alpha', name: 'Alpha' }],
  actions: [],
  bonusActions: [],
  reactions: [],
  equipment: [],
} as const

function tabFields(
  def: { nameField: (ctx: ReturnType<typeof makeContentFormCtx>) => unknown },
  buildTabs: (ctx: ReturnType<typeof makeContentFormCtx>) => { id: string; fields: unknown[] }[],
  ctx: ReturnType<typeof makeContentFormCtx>,
  tabId: string,
) {
  const tab = buildTabs(ctx).find((row) => row.id === tabId)
  expect(tab).toBeDefined()
  return [def.nameField(ctx), ...(tab!.fields as never[])]
}

const shortswordEquipment = makeEquipment({
  id: 'srd-cc-5.2.1:shortsword',
  kind: 'weapon',
  name: 'Shortsword',
  damage: { dice: { count: 1, faces: 6 } },
  damageType: 'piercing',
})

function monsterCtxWithEquipment() {
  return makeContentFormCtx({
    ...pilotMonsterFormCtx,
    equipmentCatalogStatus: 'ready',
    equipmentCatalogById: new Map([[shortswordEquipment.id, shortswordEquipment]]),
  })
}

describe('customization row identity', () => {
  it('resolves equipment-derived action titles and formats campaign availability', () => {
    const catalog = getMonsterBySlug(RULESET_ID, 'skeleton')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const shortsword = catalog.actions?.find((row) => row.id === 'shortsword')
    expect(shortsword).toBeDefined()

    const draft = {
      ...catalogSeed,
      actions: catalogSeed.actions.map((row: Record<string, unknown>) =>
        row.id === 'shortsword' ? { ...row, available: false } : row,
      ),
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })

    const rowEntry = resolved.changeSet.entries.find(
      (entry) => entry.unit === 'row' && entry.rowId === 'shortsword',
    )
    expect(rowEntry).toBeDefined()
    expect(
      resolved.changeSet.identityContext?.collections.actions?.rows.shortsword?.campaign,
    ).toBeDefined()

    const ctx = monsterCtxWithEquipment()
    const fields = tabFields(monsterFormDef, buildMonsterTabs, ctx, 'actions')
    const described = describeCustomizationEntryWithFields({
      fields,
      entry: rowEntry!,
      ctx,
      identityContext: resolved.changeSet.identityContext,
    })

    expect(described.title).toBe('Shortsword')
    expect(described.title).not.toMatch(/Untitled/i)
    const availability = described.fieldComparisons?.find(
      (row) => row.fieldLabel === 'Campaign availability',
    )
    expect(availability).toBeDefined()
    expect(availability?.comparison.seedText).toBe('Available')
    expect(availability?.comparison.campaignText).toBe('Unavailable')
    expect(availability?.comparison.seedText).not.toBe('No')
    expect(availability?.comparison.campaignText).not.toBe(PREVIEW_RAIL_EMPTY_TEXT)
  })

  it('uses seed titles for removed rows and campaign titles for additions', () => {
    const catalogSeed = { ...minimalMonsterTraitSeed }
    const policy = overlayPolicyForParticipant('monsters', 'publish')
    const addedEffective = {
      ...catalogSeed,
      traits: [...catalogSeed.traits, { id: 'extra-trait', name: 'Extra trait' }],
    }
    const removedEffective = { ...catalogSeed, traits: [] as typeof catalogSeed.traits }
    const addedWalk = createCollectingSink()
    walkOverlayChanges(catalogSeed, addedEffective, policy, addedWalk.sink, { touched: 'all' })
    const removedWalk = createCollectingSink()
    walkOverlayChanges(catalogSeed, removedEffective, policy, removedWalk.sink, { touched: 'all' })
    const addedContext = buildOverlayChangeSetIdentityContext({
      participantId: 'monsters',
      seed: catalogSeed,
      effective: addedEffective,
      entries: addedWalk.entries,
    })
    const removedContext = buildOverlayChangeSetIdentityContext({
      participantId: 'monsters',
      seed: catalogSeed,
      effective: removedEffective,
      entries: removedWalk.entries,
    })
    const ctx = monsterCtxWithEquipment()
    const fields = tabFields(monsterFormDef, buildMonsterTabs, ctx, 'statistics')
    const added = addedWalk.entries.find((e) => e.unit === 'row' && e.kind === 'added')
    const removed = removedWalk.entries.find(
      (e) => e.unit === 'row' && e.kind === 'removed' && e.rowId === 'alpha',
    )
    expect(
      describeCustomizationEntryWithFields({
        fields,
        entry: added!,
        ctx,
        identityContext: addedContext,
      }).title,
    ).toBe('Extra trait')
    expect(
      describeCustomizationEntryWithFields({
        fields,
        entry: removed!,
        ctx,
        identityContext: removedContext,
      }).title,
    ).toBe('Alpha')
  })

  it('keeps renamed rows under the new title with both names compared', () => {
    const catalog = getMonsterBySlug(RULESET_ID, 'kobold-warrior')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const firstAction = (catalogSeed.actions as Record<string, unknown>[])[0]!
    const draft = {
      ...catalogSeed,
      actions: (catalogSeed.actions as Record<string, unknown>[]).map((row) =>
        row.id === firstAction.id ? { ...row, name: 'Renamed action' } : row,
      ),
    }
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })
    const rowEntry = resolved.changeSet.entries.find((e) => e.unit === 'row')
    const ctx = monsterCtxWithEquipment()
    const fields = tabFields(monsterFormDef, buildMonsterTabs, ctx, 'actions')
    const described = describeCustomizationEntryWithFields({
      fields,
      entry: rowEntry!,
      ctx,
      identityContext: resolved.changeSet.identityContext,
    })
    expect(described.title).toBe('Renamed action')
    expect(described.title).not.toMatch(/Untitled/i)
    const nameRow = described.fieldComparisons?.find((row) => row.fieldLabel === 'Name')
    if (nameRow) {
      expect(nameRow.comparison.campaignText).toBe('Renamed action')
    }
  })

  it('resolves order list lines per side', () => {
    const catalogSeed = {
      name: 'Caster',
      traits: [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ],
    }
    const draft = {
      ...catalogSeed,
      traits: [
        { id: 'b', name: 'Beta' },
        { id: 'a', name: 'Alpha' },
      ],
    }
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })
    const orderEntry = resolved.changeSet.entries.find((e) => e.unit === 'order')
    const ctx = monsterCtxWithEquipment()
    const sections = resolveCustomizationSections(monsterFormDef, ctx, resolved.changeSet)
    const described = sections
      .flatMap((section) => section.entries)
      .find((e) => e.orderedListComparison)
    expect(described?.orderedListComparison?.seedLines[0]).toContain('Alpha')
    expect(described?.orderedListComparison?.campaignLines[0]).toContain('Beta')
  })

  it('reserves untitled copy for genuinely unnamed rows', () => {
    const described = describeCustomizationEntryWithFields({
      fields: [
        {
          kind: 'array',
          name: 'features',
          heading: { label: 'Features' },
          fields: [{ type: 'text', name: 'name', label: 'Name' }],
        },
      ],
      entry: {
        key: 'features#added',
        unit: 'row',
        kind: 'added',
        path: 'features',
        rowId: 'new',
        idKey: 'id',
      },
    })
    expect(described.title).toBe('Untitled Feature')
  })
})
