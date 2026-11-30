import { describe, expect, it } from 'vitest'

import { pickMonster } from '@/test/fixtures/pick'

import { buildMonsterDetailViewModel } from '../monster-display'
import {
  resolveTemplateTraitStatBlockRulesFacing,
  resolveTraitStatBlockRulesFacing,
  resolveTraitStatBlockRulesFacingForFormRow,
} from './resolve-trait-stat-block-rules-facing'

describe('resolveTraitStatBlockRulesFacing', () => {
  it('formats legendary resistance with lair-enabled stat-block heading', () => {
    const facing = resolveTemplateTraitStatBlockRulesFacing({
      id: 'legendary-resistance',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 4, inLair: 5 } },
      monster: { name: 'Lich', lair: { enabled: true, experience: { mode: 'suggested' } } },
    })
    expect(facing.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(facing.proseText).toContain('fails a saving throw')
  })

  it('omits in-lair notation when lair enhancements are off', () => {
    const facing = resolveTemplateTraitStatBlockRulesFacing({
      id: 'legendary-resistance',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 4, inLair: 5 } },
      monster: { name: 'Lich' },
    })
    expect(facing.heading).toBe('Legendary Resistance (4/Day)')
  })

  it('matches detail view model rules-facing fields for the lich seed', () => {
    const monster = pickMonster('lich')
    const record = monster.traits.find((trait) => trait.id === 'legendary-resistance')
    expect(record).toBeDefined()
    const detail = buildMonsterDetailViewModel({
      monster,
      creatureTypeLabel: 'Undead',
      equipmentById: new Map(),
      catalogState: 'ready',
    }).traits.find((trait) => trait.id === 'legendary-resistance')
    const facing = resolveTraitStatBlockRulesFacing({
      trait: record!,
      monster,
      record: record as Record<string, unknown>,
    })
    expect(facing).toBeDefined()
    expect(facing!.heading).toBe(detail?.name)
    expect(facing!.descriptionHtml).toBe(detail?.descriptionHtml)
    expect(facing!.proseText).toContain('fails a saving throw')
  })

  it('keeps form preview aligned with detail when lair is toggled', () => {
    const monster = pickMonster('lich')
    const row = {
      kind: 'template',
      id: 'legendary-resistance',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 4, inLair: 5 } },
    }
    const movement = [{ mode: 'walk' as const, feet: 10 as const }]
    const previewOn = resolveTraitStatBlockRulesFacingForFormRow({
      row,
      monster: {
        name: monster.name,
        movement,
        lair: { enabled: true },
        forms: monster.forms,
        movementAlternative: monster.movementAlternative,
      },
    })
    const previewOff = resolveTraitStatBlockRulesFacingForFormRow({
      row,
      monster: {
        name: monster.name,
        movement,
        lair: { enabled: false },
        forms: monster.forms,
        movementAlternative: monster.movementAlternative,
      },
    })
    expect(previewOn?.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(previewOff?.heading).toBe('Legendary Resistance (4/Day)')
  })

  it('matches draft and published spider climb when climb is an alternative', () => {
    const movement = { walk: 20 }
    const movementAlternative = {
      modes: ['climb', 'fly'] as Array<'climb' | 'fly'>,
      feet: 20 as const,
    }
    const row = { id: 'climb', definitionId: 'spider-climb' as const }
    const draft = resolveTraitStatBlockRulesFacingForFormRow({
      row,
      monster: {
        name: 'Swarm of Insects',
        movement: [{ mode: 'walk', feet: 20 }],
        movementAlternative: { modes: ['climb', 'fly'] as const, feet: 20 as const },
      },
    })
    const published = resolveTraitStatBlockRulesFacing({
      trait: row,
      monster: {
        name: 'Swarm of Insects',
        movement,
        movementAlternative,
      },
      record: row,
    })
    expect(draft?.proseText).toBe(published?.proseText)
    expect(draft?.proseText).toMatch(/^If the swarm of insects has a Climb Speed,/)
  })

  it('previews damage absorption when a damage type is configured', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: { id: 'absorb', definitionId: 'damage-absorption', damageTypeId: 'fire' },
      monster: {
        name: 'Phoenix',
        movement: [{ mode: 'walk', feet: 30 }],
      },
    })
    expect(facing?.proseText).toContain('Fire damage')
    expect(facing?.proseText).toContain('Hit Points')
  })

  it('omits grapple damage prose until relationships, roll, and damage type are set', () => {
    const monster = {
      name: 'Barbed Devil',
      movement: [{ mode: 'walk' as const, feet: 30 as const }],
    }
    const sparse = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'barbs',
        definitionId: 'grapple-damage',
        relationships: ['grappling', 'grappled-by'],
      },
      monster,
    })
    expect(sparse?.proseText.trim()).toBe('')

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'barbs',
        definitionId: 'grapple-damage',
        relationships: ['grappling', 'grappled-by'],
        damageRoll: { dice: { count: 2, faces: 6 } },
        damageTypeId: 'piercing',
      },
      monster,
    })
    expect(facing?.proseText).toContain('Piercing')
    expect(facing?.proseText).toContain('start of each of its turns')
  })

  it('previews damage aura when emanation, timing, and damage are configured', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'aura',
        definitionId: 'damage-aura',
        emanationFeet: 5,
        timing: 'end',
        affected: 'each',
        damageRoll: { dice: { count: 3, faces: 10 } },
        damageTypeId: 'fire',
      },
      monster: {
        name: 'Remorhaz',
        movement: [{ mode: 'walk', feet: 30 }],
      },
    })
    expect(facing?.proseText).toContain('Fire damage')
    expect(facing?.proseText).toMatch(/5-foot Emanation/i)
  })

  it('previews pack-tactics and light-sensitivity without persisted config', () => {
    const pack = resolveTemplateTraitStatBlockRulesFacing({
      id: 'pack-tactics',
      templateId: 'pack-tactics',
      monster: { name: 'Kobold Warrior' },
    })
    expect(pack.proseText).toContain('5 feet')
    const light = resolveTemplateTraitStatBlockRulesFacing({
      id: 'light-sensitivity',
      templateId: 'light-sensitivity',
      monster: { name: 'Kobold Warrior' },
    })
    expect(light.heading).toBe('Sunlight Sensitivity')
    expect(light.proseText).toContain('sunlight')
    expect(light.proseText).toContain('attack rolls')
  })
})
