import * as contracts from '@rpg/contracts'
import type { AuthoringRollPartial } from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'

import { normalizeMonsterFormValues } from '../form/normalize-monster-form-values'
import { monsterFormTestValues } from '../form/__tests__/fixtures/monster-form-test-values'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../form/monster-form-values'
import { buildMonsterPreviewSections } from '../form/monster-form-preview'
import { buildMonsterInput } from '../form/monster-form-values'

describe('normalizeMonsterFormValues', () => {
  it('strips inactive save branches during normalize', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [
      {
        id: 'breath',
        kind: 'save',
        name: 'Breath',
        resolution: {
          selectionMode: 'self',
          target: { kind: 'creature' },
          areaOfEffect: {
            shape: 'line',
            length: { value: 30, unit: 'ft' },
            width: { value: 5, unit: 'ft' },
          },
          method: { kind: 'saving-throw', ability: 'dex' },
          effects: [],
          outcomes: [
            { result: 'failed-save', effects: [] },
            { result: 'successful-save', effects: [] },
          ],
        },
      },
    ] as unknown as MonsterFormValues['actions']

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const action = (normalized.actions as Record<string, unknown>[])[0] as Record<string, unknown>
    expect(action).toMatchObject({
      resolution: {
        selectionMode: 'self',
        areaOfEffect: {
          shape: 'line',
          length: { value: 30, unit: 'ft' },
          width: { value: 5, unit: 'ft' },
        },
      },
    })
    expect(action.resolution as Record<string, unknown>).not.toHaveProperty('target')
  })

  it('trims form names and notes', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.forms = {
      profileFormId: 'profile',
      trueForm: { kind: 'profile', name: '  Humanoid  ' },
      definedForms: [{ id: 'bear', name: '  Bear  ', notes: '  keeps its gear  ', overrides: {} }],
    }

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })

    expect(normalized.forms).toEqual({
      profileFormId: 'profile',
      trueForm: { kind: 'profile', name: 'Humanoid' },
      definedForms: [{ id: 'bear', name: 'Bear', notes: 'keeps its gear', overrides: {} }],
    })
  })

  it('strips inactive variants and never emits a zero hit-dice count', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.sizes = ['small', 'medium']
    values.armorClass = { naturalArmorBonus: 2, useFixedAc: false }
    values.hitPoints = { kind: 'hit-dice', count: 0 }
    values.actions = [
      { id: 'claw', kind: 'natural-weapon', name: 'Claw', damage: { flat: 1 }, mode: 'melee' },
    ]

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(normalized.sizes).toEqual(['small', 'medium'])
    expect(normalized.armorClass).toEqual({ naturalArmorBonus: 2 })
    expect(normalized.hitPoints).toEqual({ kind: 'hit-dice' })
    expect(JSON.stringify(normalized)).not.toContain('"count":0')
    expect(normalized).not.toHaveProperty('hover')
    expect(normalized).not.toHaveProperty('experiencePointsOverride')
  })

  it('sends null only for baseline-present clearable keys on update', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '1/8'
    values.description = '   '
    const created = normalizeMonsterFormValues(values, {
      intent: 'draft',
      mode: 'create',
      baseline: { hover: true, description: 'Old', experiencePointsOverride: 0 },
    })
    expect(created.hover).toBeUndefined()
    expect(created.description).toBeUndefined()

    const updated = normalizeMonsterFormValues(values, {
      intent: 'publish',
      mode: 'update',
      baseline: { hover: true, description: 'Old', experiencePointsOverride: 0 },
    })
    expect(updated.hover).toBeNull()
    expect(updated.description).toBeNull()
    expect(updated.experiencePointsOverride).toBeNull()
  })

  it('tombstones movementAlternative on update when baseline had a persisted alternative', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '1/2'
    values.movementAlternative = undefined

    const updated = normalizeMonsterFormValues(values, {
      intent: 'draft',
      mode: 'update',
      baseline: {
        movementAlternative: { modes: ['climb', 'fly'], feet: 20 },
      },
    })
    expect(updated.movementAlternative).toBeNull()
  })

  it('keeps a CR 0 override and drops empty telepathy', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '0'
    values.experiencePointsOverride = 0
    values.proficiencies.languages = [{ language: 'common' }]
    values.communication = { telepathy: undefined }
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(normalized.experiencePointsOverride).toBe(0)
    expect(normalized.proficiencies).toMatchObject({
      languages: [{ language: 'common' }],
    })
    expect(normalized.communication).toEqual({})
  })

  it('preserves equipment rows when catalog ids are unresolved', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.equipment = [
      {
        entryId: 'missing',
        equipmentId: 'removed-from-catalog',
        quantity: 2,
        customName: 'Relic',
      },
    ]

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(normalized.equipment).toEqual(values.equipment)
  })

  it('omits a blank action name and keeps a custom name that matches the weapon', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.equipment = [
      { entryId: 'sword', equipmentId: 'longsword', quantity: 1, customName: 'Longsword' },
    ]
    values.actions = [
      { id: 'blank', kind: 'weapon', equipmentEntryId: 'sword', name: '   ' },
      { id: 'custom', kind: 'weapon', equipmentEntryId: 'sword', name: 'Longsword' },
    ]
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const actions = normalized.actions as { id: string; name?: string; equipmentEntryId?: string }[]
    expect(actions.find((action) => action.id === 'blank')).not.toHaveProperty('name')
    expect(actions.find((action) => action.id === 'custom')?.name).toBe('Longsword')

    values.equipment[0]!.customName = 'Rusty Shiv'
    const renamed = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const renamedActions = renamed.actions as { id: string; name?: string }[]
    expect(renamedActions.find((action) => action.id === 'custom')?.name).toBe('Longsword')
  })

  it('routes trait rolls, weapon damage, and on-hit through one parse per field', () => {
    const parseSpy = vi.spyOn(contracts, 'parseAuthoringRoll')
    parseSpy.mockClear()

    const values = monsterFormTestValues({
      name: 'Parse unification',
      traits: [
        {
          id: 'barbs',
          definitionId: 'grapple-damage',
          damageRoll: { dice: { count: 2 } } satisfies AuthoringRollPartial,
          damageTypeId: 'fire',
        },
      ] as MonsterFormValues['traits'],
      actions: [
        {
          id: 'slash',
          kind: 'weapon',
          equipmentEntryId: 'blade',
          damage: { dice: { count: 1, faces: 6 }, flatOperator: '+' },
          onHit: {
            effects: [{ kind: 'damage', damageType: 'fire', roll: { dice: { count: 2 } } }],
          },
        },
      ],
      equipment: [{ entryId: 'blade', equipmentId: 'longsword', quantity: 1 }],
    })

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const trait = (normalized.traits as Array<{ damageRoll?: unknown }>)[0]
    const action = (normalized.actions as Array<{ damage?: unknown; onHit?: unknown }>)[0]
    expect(trait?.damageRoll).toEqual({ dice: { count: 2 } })
    expect(action?.damage).toEqual({
      dice: { count: 1, faces: 6 },
      flatOperator: '+',
    })
    expect((action?.onHit as { effects?: Array<{ roll?: unknown }> })?.effects?.[0]?.roll).toEqual({
      dice: { count: 2 },
    })
    expect(parseSpy).toHaveBeenCalledTimes(3)

    parseSpy.mockRestore()
  })

  it('keeps partial weapon damage and joins a form flat into the draft roll', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [
      {
        id: 'partial',
        kind: 'weapon',
        equipmentEntryId: 'sword',
        damage: { dice: { count: 2 } },
      },
      {
        id: 'flat',
        kind: 'weapon',
        equipmentEntryId: 'bow',
        damage: { flat: 1 },
      },
      {
        id: 'open',
        kind: 'weapon',
        equipmentEntryId: 'club',
        damage: {},
      },
      { id: 'plain', kind: 'weapon', equipmentEntryId: 'dagger' },
    ] as MonsterFormValues['actions']
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const actions = normalized.actions as Array<{ id: string; damage?: unknown }>
    expect(actions.find((action) => action.id === 'partial')?.damage).toEqual({
      dice: { count: 2 },
    })
    expect(actions.find((action) => action.id === 'flat')?.damage).toEqual({ flat: 1 })
    expect(actions.find((action) => action.id === 'open')?.damage).toEqual({})
    expect(actions.find((action) => action.id === 'plain')).not.toHaveProperty('damage')
  })

  it('does not invent a damage roll or melee reach', () => {
    const input = monsterFormTestValues({
      name: 'Slash test',
      actions: [
        {
          id: 'slash',
          kind: 'attack',
          name: 'Slash',
          modes: ['melee'],
          damageType: 'slashing',
        },
      ],
    })
    const normalized = normalizeMonsterFormValues(input, { intent: 'publish', mode: 'create' })
    const row = (normalized.actions as Array<{ damage?: unknown; reach?: unknown }>)?.[0]
    expect(row?.damage).toBeUndefined()
    expect(row?.reach).toBeUndefined()
    const again = normalizeMonsterFormValues(input, { intent: 'publish', mode: 'create' })
    expect(again.actions).toEqual(normalized.actions)
  })

  it('keeps take-actions combination on draft and omits it on publish when fewer than two actions', () => {
    const values = monsterFormTestValues({
      name: 'Cunning',
      bonusActions: [
        {
          id: 'cunning',
          kind: 'take-actions',
          name: 'Cunning Action',
          standardActions: ['hide'],
          combination: 'each',
        },
      ],
    })
    const draft = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const draftRow = (draft.bonusActions as Array<{ combination?: string }>)[0]
    expect(draftRow?.combination).toBe('each')
    const published = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
    const publishedRow = (published.bonusActions as Array<{ combination?: string }>)[0]
    expect(publishedRow).not.toHaveProperty('combination')
  })

  it('matches the preview serializer', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Scout'
    const fromPreview = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const sections = buildMonsterPreviewSections(values, {
      equipmentCatalogStatus: 'ready',
      equipmentCatalogById: new Map(),
    })
    expect(sections.statistics?.facts?.some((fact) => fact.label === 'AC')).toBe(true)
    expect(fromPreview.armorClass).toEqual({})
    expect(buildMonsterInput(values, undefined, 'draft').name).toContain('Scout')
  })

  it('keeps legendary movement and drops spell invocation outside Legendary Actions', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [
      {
        id: 'cast',
        kind: 'spell',
        name: 'Spellcasting',
        spellInvocation: 'use-entry',
        castingAbility: { kind: 'shared', entryId: 'other' },
        spells: [],
      },
    ]
    values.legendaryActions = {
      actions: [
        {
          id: 'pounce',
          kind: 'action-reference',
          name: 'Pounce',
          actionIds: ['bite', ''],
          onceUntilNextTurn: true,
          movement: { allowance: 'half-speed' },
        },
      ],
    }
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const legendary = (
      normalized.legendaryActions as
        | {
            actions?: {
              actionIds?: string[]
              onceUntilNextTurn?: boolean
              movement?: { allowance?: string }
            }[]
          }
        | undefined
    )?.actions?.[0]
    const action = (normalized.actions as { spellInvocation?: string }[] | undefined)?.[0]
    expect(action).not.toHaveProperty('spellInvocation')
    expect(legendary).toMatchObject({
      actionIds: ['bite'],
      onceUntilNextTurn: true,
      movement: { allowance: 'half-speed' },
    })
  })

  it('drops a cast level stored on a legendary spell taken from Spellcasting', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.legendaryActions = {
      actions: [
        {
          id: 'presence',
          kind: 'spell',
          name: 'Commanding Presence',
          spellInvocation: 'use-entry',
          castingAbility: { kind: 'shared', entryId: 'spellcasting' },
          spells: [{ spellId: 'srd:fireball', castAtLevel: 5 }],
        },
      ],
    }
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const spell = (
      normalized.legendaryActions as {
        actions?: { spells?: { spellId?: string; castAtLevel?: number }[] }[]
      }
    )?.actions?.[0]?.spells?.[0]
    expect(spell).toEqual({ spellId: 'srd:fireball' })
    expect(spell).not.toHaveProperty('castAtLevel')
  })

  it('normalizes each spell limit without turning custom or incomplete limits into At will', () => {
    const values = resolveMonsterCreateDefaultValues()
    const daily = {
      kind: 'uses' as const,
      count: { kind: 'fixed' as const, value: 2 },
      recovery: { minimumRest: 'long' as const },
    }
    const recharge = { kind: 'recharge' as const, minRoll: 5 }
    const incomplete = { kind: 'uses' as const }
    values.actions = [
      {
        id: 'cast',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        limitedUse: daily,
        spells: [
          { spellId: 'srd:fireball', limitedUse: daily, castAtLevel: '4' as never },
          { spellId: 'srd:shield', limitedUse: recharge },
          { spellId: 'srd:light', limitedUse: incomplete },
          { spellId: 'srd:mage-hand' },
        ],
      },
    ]
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const action = (
      normalized.actions as {
        limitedUse?: unknown
        spells?: { spellId?: string; limitedUse?: unknown; castAtLevel?: unknown }[]
      }[]
    )[0]
    expect(action?.limitedUse).toEqual(daily)
    expect(action?.spells?.[0]).toEqual({
      spellId: 'srd:fireball',
      limitedUse: daily,
      castAtLevel: 4,
    })
    expect(action?.spells?.[1]?.limitedUse).toEqual(recharge)
    expect(action?.spells?.[2]?.limitedUse).toEqual(incomplete)
    expect(action?.spells?.[3]).toEqual({ spellId: 'srd:mage-hand' })
  })

  it('defaults omitted ability-source proficiency on draft rows', () => {
    const values = monsterFormTestValues({
      actions: [
        {
          id: 'slash',
          kind: 'attack',
          name: 'Slash',
          bonusSource: { reference: { kind: 'ability', ability: 'str' } },
        },
        {
          id: 'breath',
          kind: 'save',
          name: 'Breath',
          dcSource: { kind: 'ability', ability: 'con', proficient: false },
          resolution: {
            method: { kind: 'saving-throw', ability: 'dex' },
          },
        },
        { id: 'bite', kind: 'natural-weapon', name: 'Bite', mode: 'melee' },
      ],
    } as MonsterFormValues)

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const actions = normalized.actions as Record<string, unknown>[]
    expect(actions[0]?.bonusSource).toMatchObject({
      reference: { kind: 'ability', ability: 'str' },
      proficient: true,
    })
    expect(
      (
        (actions[1]?.resolution as Record<string, unknown> | undefined)?.method as
          | Record<string, unknown>
          | undefined
      )?.dcSource,
    ).toMatchObject({
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: false,
    })
    expect(actions[1]).not.toHaveProperty('dcSource')
    expect(actions[2]).not.toHaveProperty('bonusSource')
    expect(actions[2]).not.toHaveProperty('dcSource')
  })

  it('omits available on monster actions when the form value is omitted or true', () => {
    const values = monsterFormTestValues({
      actions: [
        { id: 'a', kind: 'custom', name: 'Alpha', available: true },
        { id: 'b', kind: 'custom', name: 'Beta' },
        { id: 'c', kind: 'custom', name: 'Gamma', available: false },
      ],
    } as MonsterFormValues)

    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'update' })
    const actions = normalized.actions as Record<string, unknown>[]

    expect(actions[0]).not.toHaveProperty('available')
    expect(actions[1]).not.toHaveProperty('available')
    expect(actions[2]).toMatchObject({ available: false })
  })

  it('drops inactive ability fragments when save DC source is fixed', () => {
    const values = monsterFormTestValues({
      actions: [
        {
          id: 'breath',
          kind: 'save',
          name: 'Breath',
          resolution: {
            method: {
              kind: 'saving-throw',
              ability: 'dex',
              dcSource: {
                kind: 'fixed',
                dc: 12,
                reference: { kind: 'ability', ability: 'con' },
                proficient: true,
              },
            },
          },
        },
      ],
    } as MonsterFormValues)
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    const dcSource = (
      (normalized.actions as Record<string, unknown>[])[0]?.resolution as Record<string, unknown>
    )?.method as Record<string, unknown> | undefined
    expect(dcSource?.dcSource).toEqual({ kind: 'fixed', dc: 12 })
  })
})
