import { CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { defaultCreatureTraitPresetConfig } from '@rpg/contracts'
import { resolveMonsterTraitDraftFacing } from '../domains/trait/resolve-trait-facing'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../../monsters/lib/presentation/resolve-trait-stat-block-rules-facing'

import {
  adaptMonsterTraitDraftRow,
  prepareMonsterTraitDraftRow,
} from './monster-trait-draft.adapter'

const monsterHost = {
  name: 'Iron Golem',
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
}

const CONFIGURABLE_TRAIT_PREVIEW_FILLERS: Partial<Record<string, Record<string, unknown>>> = {
  swarm: { noun: 'rat' },
  'ethereal-sight': { direction: 'both' },
  mimicry: { sounds: 'animal-and-humanoid', insightDc: 15 },
  'damage-aura': {
    emanationFeet: 5,
    timing: 'end',
    affected: 'each',
    damageRoll: { dice: { count: 3, faces: 10 } },
    damageTypeId: 'fire',
  },
  'grapple-damage': {
    damageRoll: { dice: { count: 2, faces: 6 } },
    damageTypeId: 'piercing',
  },
  'damage-absorption': { damageTypeId: 'lightning' },
  'elemental-restoration': { element: 'fire' },
  stench: { radius: 10 },
  'difficult-terrain-aura': { emanationFeet: 10 },
  'death-burst': {
    resolution: {
      selectionMode: 'self',
      method: {
        kind: 'saving-throw',
        ability: 'dex',
        dcSource: { kind: 'fixed', dc: 11 },
      },
      areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
      effects: [
        {
          id: 'fire',
          kind: 'damage',
          roll: { dice: { count: 2, faces: 6 } },
          damageType: 'fire',
        },
      ],
      outcomes: [
        {
          result: 'failed-save',
          effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
        },
        {
          result: 'successful-save',
          effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
        },
      ],
    },
  },
}

const PREVIEW_READY_WITH_DEFAULTS_ONLY = new Set<string>([
  'hold-breath',
  'illumination',
  'standing-leap',
  'regeneration',
  'water-breathing',
  'bloodied-fury',
  'elemental-form',
  'flexible-form',
  'berserk',
  'running-leap',
  'tunneler',
  'incorporeal-movement',
  'undead-fortitude',
  'freeze',
  'aura-of-authority',
  'fear-aura',
  'amphibiousness',
  'death-burst',
])

function draftPreviewReady(row: Record<string, unknown>): boolean {
  return resolveMonsterTraitDraftFacing({ row, monster: monsterHost }).status === 'ready'
}

function rulesPreviewReady(row: Record<string, unknown>): boolean {
  if (!draftPreviewReady(row)) return false
  return Boolean(
    resolveTraitStatBlockRulesFacingForFormRow({ row, monster: monsterHost })?.proseText.trim(),
  )
}

describe('adaptMonsterTraitDraftRow', () => {
  it('classifies preset rows without rehydrating acquisition defaults and strips form-only keys', () => {
    const classified = adaptMonsterTraitDraftRow({
      id: 'tunnel',
      definitionId: 'tunneler',
      tunnelDiameterFeet: 10,
      formAvailability: { onlyInFormIds: [] },
    })
    expect(classified.status).toBe('facing')
    if (classified.status !== 'facing' || classified.branch !== 'preset') return
    expect(classified.row).toMatchObject({ definitionId: 'tunneler', tunnelDiameterFeet: 10 })
    expect(classified.row).not.toHaveProperty('formAvailability')
  })

  it('normalizes incomplete roll form objects without rewriting choice field cardinality', () => {
    const prepared = prepareMonsterTraitDraftRow({
      id: 'barbs',
      definitionId: 'grapple-damage',
      relationships: ['grappling', 0],
      damageTypeId: ['piercing', 'acid'],
      interruptedByDamageTypes: ['acid', null],
      damageRoll: { dice: { count: 2, faces: 6 } },
    }) as Record<string, unknown>
    expect(prepared.damageTypeId).toEqual(['piercing', 'acid'])
    expect(prepared.relationships).toEqual(['grappling', 0])
    expect(prepared.interruptedByDamageTypes).toEqual(['acid', null])
    expect(prepared.damageRoll).toEqual({ dice: { count: 2, faces: 6 } })
  })

  it('still classifies valid scalar choice and roll values after prepare', () => {
    const prepared = prepareMonsterTraitDraftRow({
      id: 'barbs',
      definitionId: 'grapple-damage',
      relationships: ['grappling'],
      damageTypeId: 'piercing',
      damageRoll: { dice: { count: 2, faces: 6 } },
    })
    expect(adaptMonsterTraitDraftRow(prepared).status).toBe('facing')
  })

  it('keeps grapple damage incomplete until relationships, roll, and damage type are set', () => {
    const incomplete = {
      id: 'barbs',
      definitionId: 'grapple-damage',
      ...defaultCreatureTraitPresetConfig('grapple-damage'),
    }
    expect(rulesPreviewReady(incomplete)).toBe(false)
    expect(draftPreviewReady(incomplete)).toBe(false)

    const ready = {
      ...incomplete,
      damageRoll: { dice: { count: 1, faces: 6 } },
      damageTypeId: 'piercing',
    }
    expect(rulesPreviewReady(ready)).toBe(true)
    expect(draftPreviewReady(ready)).toBe(true)
    expect(
      resolveTraitStatBlockRulesFacingForFormRow({ row: ready, monster: monsterHost })?.proseText,
    ).toContain('Piercing')
  })

  it('classifies death burst while failed-save damage is in progress', () => {
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
        selectionMode: 'self',
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: { kind: 'fixed', dc: 15 },
        },
        effects: [
          {
            id: 'fire',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 6 } },
            damageType: '',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'none' }],
          },
        ],
      },
    }
    expect(adaptMonsterTraitDraftRow(row).status).toBe('facing')
  })

  it('classifies a form-realistic death burst row after family acquisition', () => {
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      familyId: 'death-burst',
      resolution: {
        selectionMode: 'self',
        areaOfEffect: {
          shape: 'emanation',
          radius: { unit: 'ft', value: undefined },
          length: { unit: 'ft', value: undefined },
        },
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: { kind: 'fixed', dc: 15 },
        },
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
      },
    }
    expect(adaptMonsterTraitDraftRow(row).status).toBe('facing')
    expect(
      resolveTraitStatBlockRulesFacingForFormRow({ row, monster: monsterHost })?.proseText,
    ).toContain('explodes when it dies')
  })

  it('classifies death burst with open save controls before ability is chosen', () => {
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
        selectionMode: 'self',
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: { kind: 'fixed', dc: 15 },
        },
      },
    }
    expect(adaptMonsterTraitDraftRow(row).status).toBe('facing')
    expect(
      resolveTraitStatBlockRulesFacingForFormRow({ row, monster: monsterHost })?.proseText,
    ).toContain('explodes when it dies')
  })

  it('keeps damage absorption incomplete until a damage type is selected', () => {
    const incomplete = { id: 'absorb', definitionId: 'damage-absorption' as const }
    expect(rulesPreviewReady(incomplete)).toBe(false)
    expect(draftPreviewReady(incomplete)).toBe(false)

    const ready = { ...incomplete, damageTypeId: 'fire' }
    expect(rulesPreviewReady(ready)).toBe(true)
    expect(draftPreviewReady(ready)).toBe(true)
  })
})

describe('configurable creature trait preset preview matrix', () => {
  it.each(CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS)(
    'classifies %s on add defaults and aligns facing readiness',
    (preset) => {
      const row = {
        id: `${preset}-row`,
        definitionId: preset,
        ...(defaultCreatureTraitPresetConfig(preset) ?? {}),
      }
      expect(adaptMonsterTraitDraftRow(row).status).toBe('facing')

      const expectsReadyWithDefaults = PREVIEW_READY_WITH_DEFAULTS_ONLY.has(preset)
      expect(rulesPreviewReady(row)).toBe(expectsReadyWithDefaults)
      expect(draftPreviewReady(row)).toBe(expectsReadyWithDefaults)

      const fillers = CONFIGURABLE_TRAIT_PREVIEW_FILLERS[preset]
      if (!fillers) return

      const filled = { ...row, ...fillers }
      expect(rulesPreviewReady(filled)).toBe(true)
      expect(draftPreviewReady(filled)).toBe(true)
      expect(rulesPreviewReady(filled)).toBe(draftPreviewReady(filled))
    },
  )
})
