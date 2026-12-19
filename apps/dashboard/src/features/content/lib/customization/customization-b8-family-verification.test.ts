import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { summarizeOverlayChanges } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { makeEquipment } from '@/test/fixtures/factories'

import { buildMonsterDetailViewModel } from '../../monsters/lib/read-model/monster-display'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import type { MonsterFormValues } from '../../monsters/lib/form/monster-form-values'
import { resolveActionStatBlockRulesFacingForForm } from '../../monsters/lib/presentation/resolve-action-stat-block-rules-facing-for-form'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { describeCustomizationEntryWithFields } from './describe-customization-entry'
import { resolveCustomizationSections } from './resolve-customization-sections'
import {
  B8_MONSTER_RULESET_ID,
  excludeLichDeathlyTeleportDraft,
  excludeSkeletonShortswordDraft,
} from './__tests__/b8-monster-availability-fixtures.lib'
import { catalogOverlaySeed, pilotMonsterFormCtx } from './__tests__/pilot-form-ctx.lib'
import { resolvePilotOverlayChanges } from './__tests__/pilot-overlay-resolve.lib'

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

function expectUnavailableRowOmittedFromDraftFacing(input: {
  values: MonsterFormValues
  ctx: ReturnType<typeof monsterCtxWithEquipment>
  actionId: string
  section: 'actions' | 'legendaryActions'
}) {
  const outcome = resolveActionStatBlockRulesFacingForForm(input)
  expect(outcome.status).toBe('incomplete')
  if (outcome.status === 'incomplete') {
    expect(outcome.reason).toEqual({ code: 'missing-rules-text' })
  }
}

describe('B8 family verification — skeleton shortsword', () => {
  it('reports one changed item across overlay, sections, and effective detail', () => {
    const catalog = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'skeleton')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const excluded = excludeSkeletonShortswordDraft(catalogSeed)
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft: excluded,
    })

    const counts = summarizeOverlayChanges(resolved.changeSet)
    expect(counts.changedItemCount).toBe(1)
    expect(counts.totalCount).toBe(1)

    const ctx = monsterCtxWithEquipment()
    const tab = buildMonsterTabs(ctx).find((row) => row.id === 'actions')
    const fields = [monsterFormDef.nameField(ctx), ...(tab!.fields as never[])]
    const sections = resolveCustomizationSections(monsterFormDef, ctx, resolved.changeSet)
    const shortswordEntry = sections
      .flatMap((section) => section.entries)
      .find((entry) => entry.title === 'Shortsword')
    expect(shortswordEntry).toBeDefined()

    const rowChange = resolved.changeSet.entries.find(
      (entry) => entry.unit === 'row' && entry.rowId === 'shortsword',
    )
    const described = describeCustomizationEntryWithFields({
      fields,
      entry: rowChange!,
      ctx,
      identityContext: resolved.changeSet.identityContext,
    })
    expect(
      described.fieldComparisons?.some((row) => row.fieldLabel === 'Campaign availability'),
    ).toBe(true)

    const vm = buildMonsterDetailViewModel({
      monster: excluded as never,
      creatureTypeLabel: 'Undead',
      equipmentById: ctx.equipmentCatalogById,
      catalogState: 'ready',
      spellsById: new Map(),
      spellCatalogStatus: 'ready',
    })
    expect(vm.actions.some((row) => row.id === 'shortsword')).toBe(false)
  })

  it('clears the last customization difference after re-enable', () => {
    const catalog = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'skeleton')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const excluded = excludeSkeletonShortswordDraft(catalogSeed)
    const restored = {
      ...excluded,
      actions: (excluded.actions as { id: string; available?: boolean }[]).map((row) =>
        row.id === 'shortsword' ? (({ available: _omit, ...rest }) => rest)(row) : row,
      ),
    }

    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft: restored,
    })

    expect(summarizeOverlayChanges(resolved.changeSet).totalCount).toBe(0)
  })
})

describe('B8 family verification — lich deathly teleport', () => {
  it('reports one changed legendary action and omits it from effective detail', () => {
    const catalog = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'lich')
    const catalogSeed = catalogOverlaySeed(catalog as Record<string, unknown>)
    const excluded = excludeLichDeathlyTeleportDraft(catalogSeed)
    const resolved = resolvePilotOverlayChanges({
      participantId: 'monsters',
      catalogSeed,
      draft: excluded,
    })

    const counts = summarizeOverlayChanges(resolved.changeSet)
    expect(counts.changedItemCount).toBe(1)

    const rowChange = resolved.changeSet.entries.find(
      (entry) => entry.unit === 'row' && entry.rowId === 'deathly-teleport',
    )
    expect(rowChange?.path).toBe('legendaryActions.actions')

    const vm = buildMonsterDetailViewModel({
      monster: excluded as never,
      creatureTypeLabel: 'Undead',
      equipmentById: new Map(),
      catalogState: 'ready',
      spellsById: new Map(),
      spellCatalogStatus: 'ready',
    })
    expect(vm.legendaryActions.some((row) => row.id === 'deathly-teleport')).toBe(false)
    expect(vm.legendaryActions.some((row) => row.id === 'disrupt-life')).toBe(true)
  })
})

describe('B8 family verification — preview facing after parent draft availability', () => {
  it('omits skeleton shortsword and lich deathly teleport from draft stat-block facing when unavailable', () => {
    const skeleton = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'skeleton')
    const skeletonSeed = catalogOverlaySeed(skeleton as Record<string, unknown>)
    const skeletonExcluded = excludeSkeletonShortswordDraft(skeletonSeed)
    const skeletonCtx = monsterCtxWithEquipment()

    expectUnavailableRowOmittedFromDraftFacing({
      values: skeletonExcluded as MonsterFormValues,
      ctx: skeletonCtx,
      actionId: 'shortsword',
      section: 'actions',
    })

    const readyFacing = resolveActionStatBlockRulesFacingForForm({
      values: skeletonSeed as MonsterFormValues,
      ctx: skeletonCtx,
      actionId: 'shortsword',
      section: 'actions',
    })
    expect(readyFacing.status).toBe('ready')

    const lich = getMonsterBySlug(B8_MONSTER_RULESET_ID, 'lich')
    const lichSeed = catalogOverlaySeed(lich as Record<string, unknown>)
    const lichExcluded = excludeLichDeathlyTeleportDraft(lichSeed)

    expectUnavailableRowOmittedFromDraftFacing({
      values: lichExcluded as MonsterFormValues,
      ctx: pilotMonsterFormCtx,
      actionId: 'deathly-teleport',
      section: 'legendaryActions',
    })

    const lichReadyFacing = resolveActionStatBlockRulesFacingForForm({
      values: lichSeed as MonsterFormValues,
      ctx: pilotMonsterFormCtx,
      actionId: 'deathly-teleport',
      section: 'legendaryActions',
    })
    expect(lichReadyFacing.status).toBe('ready')
  })
})
