import { describe, expect, it } from 'vitest'

import {
  applyResolutionStructuralCleanup,
  getEffectKindAvailability,
  getMethodAvailability,
  planResolutionChange,
  resolutionChangeRequiresConfirm,
} from '../selection-policy'
import type { ResolutionSelectionState } from '../selection-types'

function distanceRangedState(
  overrides: Partial<ResolutionSelectionState> = {},
): ResolutionSelectionState {
  return {
    proximityKind: 'distance',
    proximityDistanceFt: 120,
    targetKind: 'creature-or-object',
    targetCount: 1,
    methodKind: 'attack',
    attackType: 'ranged-spell',
    applicationPatternKind: 'projectiles',
    projectileCount: 3,
    projectileUnitLabelSingular: 'dart',
    projectileUnitLabelPlural: 'darts',
    effects: [{ id: 'damage', kind: 'damage' }],
    ...overrides,
  }
}

describe('getMethodAvailability', () => {
  it('disallows ranged spell attack for touch proximity in targets mode', () => {
    const availability = getMethodAvailability(
      {
        selectionMode: 'targets',
        proximityKind: 'touch',
        targetKind: 'creature',
        targetCount: 1,
      },
      'ranged-spell',
    )
    expect(availability.allowed).toBe(false)
    expect(availability.reason?.code).toBe('method-incompatible-with-proximity')
  })

  it('blocks attack methods for self mode without area', () => {
    const availability = getMethodAvailability(
      { selectionMode: 'self', hasAreaOfEffect: false },
      'ranged-spell',
    )
    expect(availability.allowed).toBe(false)
    expect(availability.reason?.code).toBe('method-incompatible-with-selection-mode')
    expect(availability.reason).toMatchObject({
      compatibility: 'unsupported',
      reasonCode: 'attack-unsupported-for-self-without-area',
    })
  })

  it('blocks deferred saving throw for self mode without area', () => {
    const availability = getMethodAvailability(
      { selectionMode: 'self', hasAreaOfEffect: false },
      'saving-throw',
    )
    expect(availability.allowed).toBe(false)
    expect(availability.reason).toMatchObject({
      compatibility: 'deferred',
      reasonCode: 'saving-throw-deferred-for-self-without-area',
    })
  })

  it('allows automatic for self mode without area', () => {
    expect(
      getMethodAvailability({ selectionMode: 'self', hasAreaOfEffect: false }, 'automatic').allowed,
    ).toBe(true)
  })

  it('defers attack for point mode', () => {
    const availability = getMethodAvailability(
      { selectionMode: 'point', hasAreaOfEffect: true, originDistanceFt: 150 },
      'melee-spell',
    )
    expect(availability.allowed).toBe(false)
    expect(availability.reason).toMatchObject({
      compatibility: 'deferred',
      reasonCode: 'attack-deferred-for-point-selection',
    })
  })
})

describe('getEffectKindAvailability', () => {
  it('disallows healing for ranged spell attack resolution', () => {
    const availability = getEffectKindAvailability(distanceRangedState(), 'healing')
    expect(availability.allowed).toBe(false)
    expect(availability.reason?.code).toBe('effect-kind-unsupported-for-method')
  })

  it('disallows healing for object targets', () => {
    const availability = getEffectKindAvailability(
      {
        proximityKind: 'touch',
        targetKind: 'object',
        targetCount: 1,
        methodKind: 'automatic',
        applicationPatternKind: 'none',
      },
      'healing',
    )

    expect(availability.allowed).toBe(false)
    expect(availability.reason?.code).toBe('effect-kind-incompatible-with-target')
  })
})

describe('planResolutionChange', () => {
  it('targets→self flags incompatible attack method without coercing method', () => {
    const before = { ...distanceRangedState(), selectionMode: 'targets' as const }
    const plan = planResolutionChange(before, { field: 'selectionMode', value: 'self' })

    expect(plan.requestedPatch).toEqual({ selectionMode: 'self' })
    expect(plan.incompatibleSelections).toEqual([
      { field: 'method', currentOption: 'ranged-spell' },
    ])
    expect(plan.cleanupPatch.methodKind).toBeUndefined()
    expect(plan.effectsToRemove).toEqual([])
    expect(resolutionChangeRequiresConfirm(plan)).toBe(true)
  })

  it('saving-throw→attack clears saveAbility without confirm', () => {
    const before: ResolutionSelectionState = {
      proximityKind: 'touch',
      targetKind: 'creature',
      targetCount: 1,
      methodKind: 'saving-throw',
      saveAbility: 'con',
      applicationPatternKind: 'none',
      effects: [{ id: 'damage', kind: 'damage' }],
    }

    const plan = planResolutionChange(before, { field: 'methodOption', value: 'melee-spell' })

    expect(plan.cleanupPatch.saveAbility).toBeUndefined()
    expect(plan.incompatibleSelections).toEqual([])
    expect(plan.effectsToRemove).toEqual([])
    expect(resolutionChangeRequiresConfirm(plan)).toBe(false)
  })

  it('requires confirm when effects would be removed', () => {
    const before: ResolutionSelectionState = {
      proximityKind: 'distance',
      proximityDistanceFt: 120,
      targetKind: 'creature',
      targetCount: 1,
      methodKind: 'automatic',
      applicationPatternKind: 'none',
      effects: [
        { id: 'damage', kind: 'damage' },
        { id: 'healing', kind: 'healing' },
      ],
    }

    const plan = planResolutionChange(before, {
      field: 'methodOption',
      value: 'ranged-spell',
    })

    expect(plan.effectsToRemove).toEqual([{ id: 'healing', kind: 'healing' }])
    expect(resolutionChangeRequiresConfirm(plan)).toBe(true)
  })

  it('collects advisory warnings for self damage and duplicate healing', () => {
    const plan = planResolutionChange(
      {
        selectionMode: 'self',
        targetKind: 'creature',
        targetCount: 1,
        methodKind: 'automatic',
        applicationPatternKind: 'none',
        effects: [
          { id: 'damage', kind: 'damage' },
          { id: 'heal-1', kind: 'healing' },
          { id: 'heal-2', kind: 'healing' },
        ],
      },
      { field: 'selectionMode', value: 'self' },
    )

    expect(plan.warnings).toEqual([
      { code: 'self-with-damage' },
      { code: 'multiple-healing-effects' },
    ])
  })

  it('warns when check-based resolution has no damage effect', () => {
    const plan = planResolutionChange(
      {
        proximityKind: 'touch',
        targetKind: 'creature',
        targetCount: 1,
        methodKind: 'saving-throw',
        saveAbility: 'con',
        applicationPatternKind: 'none',
        effects: [{ id: 'healing', kind: 'healing' }],
      },
      { field: 'methodOption', value: 'saving-throw' },
    )

    expect(plan.warnings).toContainEqual({ code: 'check-without-damage-effect' })
  })

  it('warns when automatic distance resolution has no projectile pattern', () => {
    const plan = planResolutionChange(
      {
        proximityKind: 'distance',
        proximityDistanceFt: 60,
        targetKind: 'creature',
        targetCount: 1,
        methodKind: 'automatic',
        applicationPatternKind: 'none',
        effects: [{ id: 'damage', kind: 'damage' }],
      },
      { field: 'methodOption', value: 'automatic' },
    )

    expect(plan.warnings).toContainEqual({ code: 'automatic-distance-without-pattern' })
  })
})

describe('planResolutionChange selectionMode', () => {
  it('targets→point clears target fields in cleanupPatch', () => {
    const before: ResolutionSelectionState = {
      selectionMode: 'targets',
      proximityKind: 'distance',
      proximityDistanceFt: 120,
      targetKind: 'creature',
      targetCount: 1,
      countKind: 'exact',
      methodKind: 'saving-throw',
      saveAbility: 'dex',
      applicationPatternKind: 'none',
      effects: [{ id: 'damage', kind: 'damage' }],
    }

    const plan = planResolutionChange(before, { field: 'selectionMode', value: 'point' })

    expect(plan.requestedPatch).toEqual({ selectionMode: 'point' })
    expect(plan.cleanupPatch.targetCount).toBeUndefined()
    expect(plan.cleanupPatch.proximityKind).toBeUndefined()
  })

  it('point→targets clears origin and area in cleanupPatch', () => {
    const before: ResolutionSelectionState = {
      selectionMode: 'point',
      originDistanceFt: 150,
      hasAreaOfEffect: true,
      areaOfEffectShape: 'sphere',
      proximityKind: 'distance',
      methodKind: 'saving-throw',
      saveAbility: 'dex',
      applicationPatternKind: 'none',
      effects: [{ id: 'damage', kind: 'damage' }],
    }

    const plan = planResolutionChange(before, { field: 'selectionMode', value: 'targets' })

    expect(plan.cleanupPatch.originDistanceFt).toBeUndefined()
    expect(plan.cleanupPatch.hasAreaOfEffect).toBe(false)
    expect(plan.cleanupPatch.targetCount).toBe(1)
    expect(plan.cleanupPatch.countKind).toBe('exact')
  })

  it.each([
    {
      label: 'self→none',
      before: {
        selectionMode: 'self' as const,
        hasAreaOfEffect: true,
        areaOfEffectShape: 'cone',
        methodKind: 'saving-throw' as const,
        saveAbility: 'dex',
        applicationPatternKind: 'none' as const,
        effects: [{ id: 'damage', kind: 'damage' }],
      },
      next: 'none' as const,
      expectCleanup: { hasAreaOfEffect: false, areaOfEffectShape: undefined },
    },
    {
      label: 'point→self',
      before: {
        selectionMode: 'point' as const,
        originDistanceFt: 150,
        hasAreaOfEffect: true,
        areaOfEffectShape: 'sphere',
        methodKind: 'saving-throw' as const,
        saveAbility: 'dex',
        applicationPatternKind: 'none' as const,
        effects: [{ id: 'damage', kind: 'damage' }],
      },
      next: 'self' as const,
      expectCleanup: { originDistanceFt: undefined },
    },
    {
      label: 'targets→none',
      before: {
        selectionMode: 'targets' as const,
        proximityKind: 'touch' as const,
        targetKind: 'creature',
        targetCount: 1,
        methodKind: 'automatic' as const,
        applicationPatternKind: 'none' as const,
        effects: [{ id: 'healing', kind: 'healing' }],
      },
      next: 'none' as const,
      expectCleanup: { targetCount: undefined, proximityKind: undefined },
    },
    {
      label: 'point→none',
      before: {
        selectionMode: 'point' as const,
        originDistanceFt: 120,
        hasAreaOfEffect: true,
        areaOfEffectShape: 'sphere',
        methodKind: 'saving-throw' as const,
        saveAbility: 'dex',
        applicationPatternKind: 'none' as const,
        effects: [{ id: 'damage', kind: 'damage' }],
      },
      next: 'none' as const,
      expectCleanup: {
        originDistanceFt: undefined,
        hasAreaOfEffect: false,
        areaOfEffectShape: undefined,
      },
    },
  ])('$label applies expected cleanupPatch fields', ({ before, next, expectCleanup }) => {
    const plan = planResolutionChange(before, { field: 'selectionMode', value: next })
    expect(plan.cleanupPatch).toMatchObject(expectCleanup)
  })
})

describe('applyResolutionStructuralCleanup', () => {
  it('clears hidden dependent fields without removing method or effects', () => {
    const state: ResolutionSelectionState = {
      proximityKind: 'touch',
      proximityDistanceFt: 60,
      targetKind: 'creature',
      targetCount: 1,
      methodKind: 'attack',
      attackType: 'melee-spell',
      applicationPatternKind: 'none',
      saveAbility: 'wis',
      effects: [{ id: 'damage', kind: 'damage' }],
    }

    const patch = applyResolutionStructuralCleanup(state)

    expect(patch.proximityDistanceFt).toBeUndefined()
    expect(patch.saveAbility).toBeUndefined()
    expect(patch.methodKind).toBeUndefined()
    expect(patch.effects).toBeUndefined()
  })
})
