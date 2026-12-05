import { describe, expect, it } from 'vitest'

import { monsterActionSchema } from '../../../../content/monster/action/index'
import { CONE_AREA } from '../../../../content/monster/__tests__/fixtures/test-fixtures'
import { appendMonsterActionSupplementalText } from '../../action/monster-action-supplemental-prose'
import {
  BREATH_MECHANICAL_CLAUSE_MARKERS,
  snapshotRegisteredBreathPresetFacing,
} from '../../__tests__/fixtures/save-breath-verification-fixtures'
import { formatMonsterSaveAction } from '../format-monster-save-action'

const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }

describe('formatMonsterSaveAction target requirements', () => {
  it('prints a trample target in the saving throw sentence', () => {
    const parsed = monsterActionSchema.parse({
      id: 'trample',
      kind: 'save',
      name: 'Trample',
      resolution: {
        selectionMode: 'targets',
        target: {
          count: 1,
          kind: 'creature',
          proximity: { kind: 'distance', distance: { value: 5, unit: 'ft' } },
          requirements: [{ kind: 'condition', presence: 'has', ids: ['prone'] }],
        },
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'str' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'damage',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 10 } },
            damageType: 'bludgeoning',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Trample',
      abilityScores: scores,
      proficiencyBonus: 3,
    })
    expect(formatted.body).toContain(
      'Dexterity Saving Throw: DC 11, one creature within 5 feet that has the Prone condition.',
    )
  })
})

describe('formatMonsterSaveAction save DC parity', () => {
  const scores = { str: 16, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }

  it('derives non-proficient ability DC without proficiency bonus', () => {
    const parsed = monsterActionSchema.parse({
      id: 'shove',
      kind: 'save',
      name: 'Shove',
      resolution: {
        selectionMode: 'targets',
        target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
        method: {
          kind: 'saving-throw',
          ability: 'str',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'str' },
            proficient: false,
          },
        },
        effects: [
          {
            id: 'damage',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 4 } },
            damageType: 'bludgeoning',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Shove',
      abilityScores: scores,
      proficiencyBonus: undefined,
    })
    expect(formatted.body).toContain('Strength Saving Throw: DC 11,')
  })

  it('omits the DC number when proficiency is required but bonus is missing', () => {
    const parsed = monsterActionSchema.parse({
      id: 'breath',
      kind: 'save',
      name: 'Breath',
      resolution: {
        selectionMode: 'targets',
        target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'str' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'damage',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Breath',
      abilityScores: scores,
      proficiencyBonus: undefined,
    })
    expect(formatted.body).toContain('Dexterity Saving Throw: DC —,')
  })
})

describe('formatMonsterSaveAction save outcome extensions', () => {
  const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }

  it('keeps hell hound style damage breath without outcome effect duplication', () => {
    const parsed = monsterActionSchema.parse({
      id: 'fire-breath',
      kind: 'save',
      name: 'Fire Breath',
      resolution: {
        selectionMode: 'self',
        areaOfEffect: CONE_AREA,
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'dex' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'damage',
            kind: 'damage',
            roll: { dice: { count: 4, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Fire Breath',
      abilityScores: scores,
      proficiencyBonus: 3,
    })
    expect(formatted.body).toBe(
      'Dexterity Saving Throw: DC 11, each creature in a 15-foot Cone. Failure: 14 (4d6) Fire damage. Success: Half damage.',
    )
  })

  it('renders repeat save labels and condition replacement', () => {
    const parsed = monsterActionSchema.parse({
      id: 'petrifying-breath',
      kind: 'save',
      name: 'Petrifying Breath',
      resolution: {
        selectionMode: 'self',
        areaOfEffect: { ...CONE_AREA, length: { value: 30, unit: 'ft' } },
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'con' },
            proficient: true,
          },
        },
        effects: [],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'condition', conditionId: 'restrained' }],
            repeatSave: {
              timing: { participant: 'target', boundary: 'end', which: 'next' },
              secondFailure: {
                effects: [
                  {
                    kind: 'condition',
                    conditionId: 'petrified',
                    replacesConditionId: 'restrained',
                  },
                ],
              },
            },
          },
          { result: 'successful-save', effects: [] },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Petrifying Breath',
      abilityScores: scores,
      proficiencyBonus: 3,
    })
    expect(formatted.body).toContain('First Failure:')
    expect(formatted.body).toContain('At the end of its next turn, it repeats the saving throw.')
    expect(formatted.body).toContain(
      'The target has the Petrified condition instead of the Restrained condition.',
    )
    expect(formatted.body).toContain('Second Failure:')
  })

  it('renders failure or success and keeps envelope-only saves compact', () => {
    const underwater = monsterActionSchema.parse({
      id: 'fire-breath-rider',
      kind: 'save',
      name: 'Fire Breath',
      resolution: {
        selectionMode: 'self',
        areaOfEffect: CONE_AREA,
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'dex' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'damage',
            kind: 'damage',
            roll: { dice: { count: 4, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
          },
          {
            result: 'failed-or-successful-save',
            effects: [
              {
                kind: 'note',
                description: "Being underwater doesn't grant Resistance to this Fire damage.",
              },
            ],
          },
        ],
      },
    })
    if (underwater.kind !== 'save') throw new Error('expected save')
    const formatted = formatMonsterSaveAction({
      action: underwater,
      name: 'Fire Breath',
      abilityScores: scores,
      proficiencyBonus: 3,
    })
    expect(formatted.body).toContain('Failure or Success:')
    expect(formatted.body).toContain("Being underwater doesn't grant Resistance")
  })

  it('joins consecutive damage with plus and phrases mixed success amounts per definition', () => {
    const parsed = monsterActionSchema.parse({
      id: 'constrict',
      kind: 'save',
      name: 'Constrict',
      resolution: {
        selectionMode: 'targets',
        target: {
          count: 1,
          kind: 'creature',
          proximity: { kind: 'reach', distance: { value: 5, unit: 'ft' } },
        },
        method: {
          kind: 'saving-throw',
          ability: 'str',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'str' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'bludgeoning',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 }, flat: 4 },
            damageType: 'bludgeoning',
          },
          {
            id: 'fire-full',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire',
          },
          {
            id: 'fire-half',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [
              { kind: 'effect-reference', effectId: 'bludgeoning', amount: 'full' },
              { kind: 'effect-reference', effectId: 'fire-full', amount: 'full' },
              { kind: 'effect-reference', effectId: 'fire-half', amount: 'full' },
            ],
          },
          {
            result: 'successful-save',
            effects: [
              { kind: 'effect-reference', effectId: 'bludgeoning', amount: 'none' },
              { kind: 'effect-reference', effectId: 'fire-full', amount: 'full' },
              { kind: 'effect-reference', effectId: 'fire-half', amount: 'half' },
            ],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Constrict',
      abilityScores: scores,
      proficiencyBonus: 2,
    })
    expect(formatted.body).toContain(
      'Failure: 11 (2d6 + 4) Bludgeoning damage plus 7 (2d6) Fire damage plus 3 (1d6) Fire damage.',
    )
    expect(formatted.body).toContain(
      'Success: 7 (2d6) Fire damage plus half of 3 (1d6) Fire damage.',
    )
    expect(formatted.body).not.toContain('Success: No damage')
  })

  it('omits a success sentence when every damage reference is none', () => {
    const parsed = monsterActionSchema.parse({
      id: 'bite',
      kind: 'save',
      name: 'Bite',
      resolution: {
        selectionMode: 'targets',
        target: {
          count: 1,
          kind: 'creature',
          proximity: { kind: 'reach' },
        },
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'str' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'piercing',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 4 }, flat: 4 },
            damageType: 'piercing',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'piercing', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'piercing', amount: 'none' }],
          },
        ],
      },
    })
    if (parsed.kind !== 'save') throw new Error('expected a save')
    const formatted = formatMonsterSaveAction({
      action: parsed,
      name: 'Bite',
      abilityScores: scores,
      proficiencyBonus: 2,
    })
    expect(formatted.body).not.toContain('Success:')
  })
})

describe('formatMonsterSaveAction registered breath presets', () => {
  const scores = { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }

  it('formats steam breath with underwater failure-or-success note', () => {
    const { action, mechanicalBody } = snapshotRegisteredBreathPresetFacing('steam-breath')
    if (action.kind !== 'save') throw new Error('expected save')
    const formatted = formatMonsterSaveAction({
      action,
      name: 'Steam Breath',
      abilityScores: scores,
      proficiencyBonus: 2,
    })
    expect(formatted.body).toBe(mechanicalBody)
    expect(formatted.body).toContain('Failure or Success:')
    expect(formatted.body).toContain("Being underwater doesn't grant Resistance")
    expect(formatted.body).toContain('Half damage.')
  })

  it('formats blinding breath with turn-bound blinded condition', () => {
    const { mechanicalBody } = snapshotRegisteredBreathPresetFacing('blinding-breath')
    expect(mechanicalBody).toContain('Dexterity Saving Throw:')
    expect(mechanicalBody).toContain('Blinded condition')
    expect(mechanicalBody).not.toContain('Half damage')
  })

  it('formats registered petrifying breath with repeat-save replacement', () => {
    const { mechanicalBody } = snapshotRegisteredBreathPresetFacing('petrifying-breath')
    expect(mechanicalBody).toContain('30-foot Cone')
    expect(mechanicalBody).toContain('Restrained condition')
    expect(mechanicalBody).toContain('Petrified condition instead of the Restrained condition')
  })

  it('formats repulsion breath with prone condition and push note', () => {
    const { mechanicalBody } = snapshotRegisteredBreathPresetFacing('repulsion-breath')
    expect(mechanicalBody).toContain('Strength Saving Throw:')
    expect(mechanicalBody).toContain('Prone condition')
    expect(mechanicalBody).toContain('pushed up to 40 feet')
  })

  it('formats slowing breath riders as a failure note', () => {
    const { mechanicalBody } = snapshotRegisteredBreathPresetFacing('slowing-breath')
    expect(mechanicalBody).toContain("can't take Reactions")
    expect(mechanicalBody).toContain('end of its next turn')
  })

  it('formats weakening breath with occupant clause and repeat-save note', () => {
    const { mechanicalBody } = snapshotRegisteredBreathPresetFacing('weakening-breath')
    expect(mechanicalBody).toContain("isn't currently affected by this breath")
    expect(mechanicalBody).toContain('Disadvantage on Strength-based D20 Tests')
    expect(mechanicalBody).toContain('After 1 minute, it succeeds automatically')
  })

  it('appends sleep breath wake rules without duplicating mechanical save sentences', () => {
    const { mechanicalBody, action, supplementalText } =
      snapshotRegisteredBreathPresetFacing('sleep-breath')
    if (action.kind !== 'save') throw new Error('expected save action')
    const combined = appendMonsterActionSupplementalText(mechanicalBody, action.description)
    expect(combined).toContain('wake the target')
    expect(combined.indexOf('First Failure:')).toBe(mechanicalBody.indexOf('First Failure:'))
    for (const marker of BREATH_MECHANICAL_CLAUSE_MARKERS) {
      expect(supplementalText).not.toContain(marker)
    }
  })
})
