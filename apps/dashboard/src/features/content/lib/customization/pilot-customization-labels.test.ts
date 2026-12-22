import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'
import type { FormItem } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { coreAttributesFields } from '../../classes/lib/class-basics-form-fields'
import { buildClassTabs } from '../../classes/lib/class-form-fields'
import { classFormDef } from '../../classes/lib/class-form-def'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { buildSpellTabs } from '../../spells/lib/spell-form-fields'
import { spellFormDef } from '../../spells/lib/spell-form-def'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { describeCustomizationEntryWithFields } from './describe-customization-entry'
import {
  pilotClassFormCtx,
  pilotMonsterFormCtx,
  pilotSpellFormCtx,
} from './__tests__/pilot-form-ctx.lib'
import { loadSeedClasses } from '@rpg/catalog/classes'

const fighter = loadSeedClasses('srd-cc-5.2.1').find((row) => row.slug === 'fighter')!
const classCtx = pilotClassFormCtx(fighter)
const spellCtx = pilotSpellFormCtx
const monsterCtx = pilotMonsterFormCtx

function tabFields(
  def: { nameField: (ctx: ContentFormCtx) => FormItem },
  buildTabs: (ctx: ContentFormCtx) => { id: string; fields: FormItem[] }[],
  ctx: ContentFormCtx,
  tabId: string,
): FormItem[] {
  const tab = buildTabs(ctx).find((row) => row.id === tabId)
  expect(tab).toBeDefined()
  return [def.nameField(ctx), ...tab!.fields]
}

describe('pilot customization labels', () => {
  it('classes: uses form labels for basics value changes', () => {
    const described = describeCustomizationEntryWithFields({
      fields: [classFormDef.nameField(classCtx), ...coreAttributesFields(classCtx)],
      entry: {
        key: 'hitDie',
        unit: 'value',
        kind: 'changed',
        path: 'hitDie',
        seedValue: 10,
        campaignValue: 12,
      },
    })
    expect(described.title).toBe('Hit die')
    expect(described.title).not.toContain('hitDie')
  })

  it('classes: singularizes unnamed feature rows', () => {
    const featuresTab = buildClassTabs(classCtx).find((tab) => tab.id === 'features')
    expect(featuresTab).toBeDefined()
    const described = describeCustomizationEntryWithFields({
      fields: featuresTab!.fields as never,
      entry: {
        key: 'features#added',
        unit: 'row',
        kind: 'added',
        path: 'features',
        rowId: 'new-id',
        idKey: 'id',
      },
    })
    expect(described.title).toMatch(/^Untitled /)
    expect(described.title).not.toContain('features')
  })

  it('spells: resolves school select labels from vocabulary', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tabFields(spellFormDef, buildSpellTabs, spellCtx, 'basics'),
      entry: {
        key: 'school',
        unit: 'value',
        kind: 'changed',
        path: 'school',
        seedValue: 'evocation',
        campaignValue: 'abjuration',
      },
    })
    expect(described.title).toBe('School')
    expect(described.comparison?.seedText).toBe('Evocation')
    expect(described.comparison?.campaignText).toBe('Abjuration')
  })

  it('monsters: labels identity paths via pathOwners wiring', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tabFields(monsterFormDef, buildMonsterTabs, monsterCtx, 'identity'),
      entry: {
        key: 'name',
        unit: 'value',
        kind: 'changed',
        path: 'name',
        seedValue: 'Owlbear',
        campaignValue: 'Campaign Owlbear',
      },
    })
    expect(described.title).toBe('Name')
    expect(described.comparison?.campaignText).toBe('Campaign Owlbear')
  })

  it('monsters: renders empty statistics values with preview rail copy', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tabFields(monsterFormDef, buildMonsterTabs, monsterCtx, 'statistics'),
      entry: {
        key: 'experiencePointsOverride',
        unit: 'value',
        kind: 'changed',
        path: 'experiencePointsOverride',
        seedValue: null,
        campaignValue: 100,
      },
    })
    expect(described.comparison?.seedText).toBe(PREVIEW_RAIL_EMPTY_TEXT)
  })
})
