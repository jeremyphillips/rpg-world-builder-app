import { getMonsterBySlug } from '@rpg/catalog/monsters'
import {
  buildOverlayChangeSetIdentityContext,
  createCollectingSink,
  overlayPolicyForParticipant,
  walkOverlayChanges,
} from '@rpg/contracts'
import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'
import type { FormItem } from '@rpg/ui/form'
import type { OverlayChangeEntry, OverlayFieldChange, OverlayRowChangeEntry } from '@rpg/contracts'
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
  def: { nameField: (ctx: ReturnType<typeof makeContentFormCtx>) => FormItem },
  buildTabs: (ctx: ReturnType<typeof makeContentFormCtx>) => { id: string; fields: FormItem[] }[],
  ctx: ReturnType<typeof makeContentFormCtx>,
  tabId: string,
): FormItem[] {
  const tab = buildTabs(ctx).find((row) => row.id === tabId)
  expect(tab).toBeDefined()
  return [def.nameField(ctx), ...tab!.fields]
}

function rowFieldChanges(entry: OverlayChangeEntry | undefined): OverlayFieldChange[] | undefined {
  return entry?.unit === 'row' ? (entry as OverlayRowChangeEntry).fieldChanges : undefined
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
      actions: (catalogSeed.actions as Record<string, unknown>[]).map((row) =>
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

  it('treats omitted and true body-row availability as equivalent in overlay changes', () => {
    const catalog = getMonsterBySlug(RULESET_ID, 'skeleton')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>) as Record<
      string,
      unknown
    > & { actions: Record<string, unknown>[] }
    const draftExplicitTrue = {
      ...catalogSeed,
      actions: catalogSeed.actions.map((row) =>
        row.id === 'shortsword' ? { ...row, available: true } : row,
      ),
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft: draftExplicitTrue,
    })

    const rowEntry = resolved.changeSet.entries.find(
      (entry) => entry.unit === 'row' && entry.rowId === 'shortsword',
    )
    const availabilityChange = rowFieldChanges(rowEntry)?.find(
      (change) => change.path === 'available',
    )
    expect(availabilityChange).toBeUndefined()
  })

  it('uses seed titles for removed rows and campaign titles for additions', () => {
    const catalogSeed = { ...minimalMonsterTraitSeed }
    const policy = overlayPolicyForParticipant('monsters', 'publish')
    const addedEffective = {
      ...catalogSeed,
      traits: [...catalogSeed.traits, { id: 'extra-trait', name: 'Extra trait' }],
    }
    const removedEffective = { ...catalogSeed, traits: [] as unknown as typeof catalogSeed.traits }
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
    const ctx = monsterCtxWithEquipment()
    const sections = resolveCustomizationSections(monsterFormDef, ctx, resolved.changeSet)
    const described = sections
      .flatMap((section) => section.entries)
      .find((e) => e.orderedListComparison)
    expect(described?.orderedListComparison?.seedLines[0]).toContain('Alpha')
    expect(described?.orderedListComparison?.campaignLines[0]).toContain('Beta')
  })

  it('resolves the same row id under different parent collections independently', () => {
    const catalogSeed = {
      name: 'Dual sections',
      actions: [{ id: 'shared-id', name: 'Action title', kind: 'custom', description: '' }],
      traits: [{ id: 'shared-id', name: 'Trait title' }],
    }
    const draft = {
      ...catalogSeed,
      actions: [
        {
          id: 'shared-id',
          name: 'Action renamed',
          kind: 'custom',
          description: '',
        },
      ],
      traits: [{ id: 'shared-id', name: 'Trait renamed' }],
    }
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft,
    })

    const rowEntries = resolved.changeSet.entries.filter(
      (entry) => entry.unit === 'row' && entry.rowId === 'shared-id',
    )
    expect(rowEntries).toHaveLength(2)
    expect(rowEntries.map((entry) => entry.path).sort()).toEqual(['actions', 'traits'])

    const actionEntry = rowEntries.find((entry) => entry.path === 'actions')
    const traitEntry = rowEntries.find((entry) => entry.path === 'traits')
    expect(actionEntry).toBeDefined()
    expect(traitEntry).toBeDefined()

    const ctx = monsterCtxWithEquipment()
    const fields = tabFields(monsterFormDef, buildMonsterTabs, ctx, 'actions')
    const described = describeCustomizationEntryWithFields({
      fields,
      entry: actionEntry!,
      ctx,
      identityContext: resolved.changeSet.identityContext,
    })
    expect(described.title).toBe('Action renamed')
    expect(
      resolved.changeSet.identityContext?.collections.actions?.rows['shared-id']?.seed?.name,
    ).toBe('Action title')
    expect(
      resolved.changeSet.identityContext?.collections.traits?.rows['shared-id']?.seed?.name,
    ).toBe('Trait title')
    expect(
      resolved.changeSet.identityContext?.collections.traits?.rows['shared-id']?.campaign?.name,
    ).toBe('Trait renamed')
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
