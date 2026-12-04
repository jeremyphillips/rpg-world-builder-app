import { describe, expect, it } from 'vitest'

import {
  effectResolutionMethodDraftSchema,
  effectResolutionMethodSchema,
  resolutionAutomaticMethodSchema,
  resolutionSavingThrowMethodDraftSchema,
  resolutionSavingThrowMethodSchema,
} from '../../envelope/schema'
import {
  SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
  spellResolutionMethodSchema,
} from '../../../../spell/resolution/schema'

const COMPLETE_SAVE_METHOD = {
  kind: 'saving-throw',
  ability: 'dex',
  dcSource: { kind: 'fixed', dc: 15 },
} as const

describe('effect resolution method contract', () => {
  it('rejects dcSource on automatic and attack methods', () => {
    expect(
      resolutionAutomaticMethodSchema.safeParse({
        kind: 'automatic',
        dcSource: { kind: 'fixed', dc: 10 },
      }).success,
    ).toBe(false)
    expect(
      spellResolutionMethodSchema.safeParse({
        kind: 'attack',
        attackType: 'ranged-spell',
        dcSource: { kind: 'fixed', dc: 10 },
      }).success,
    ).toBe(false)
  })

  it('rejects publish saving throws without a complete source', () => {
    expect(
      resolutionSavingThrowMethodSchema.safeParse({ kind: 'saving-throw', ability: 'dex' }).success,
    ).toBe(false)
    expect(
      effectResolutionMethodSchema.safeParse({ kind: 'saving-throw', ability: 'dex' }).success,
    ).toBe(false)
  })

  it('accepts partial saving throws on the draft schema', () => {
    expect(
      resolutionSavingThrowMethodDraftSchema.safeParse({ kind: 'saving-throw', ability: 'dex' })
        .success,
    ).toBe(true)
    expect(
      effectResolutionMethodDraftSchema.safeParse({ kind: 'saving-throw', ability: 'dex' }).success,
    ).toBe(true)
  })

  it('accepts a complete publish saving throw', () => {
    expect(resolutionSavingThrowMethodSchema.parse(COMPLETE_SAVE_METHOD)).toEqual(
      COMPLETE_SAVE_METHOD,
    )
  })

  it('rejects spell saving throws without a complete dcSource', () => {
    expect(
      spellResolutionMethodSchema.safeParse({ kind: 'saving-throw', ability: 'wis' }).success,
    ).toBe(false)
  })

  it('accepts spell saving throws with caster dcSource', () => {
    expect(
      spellResolutionMethodSchema.parse({
        kind: 'saving-throw',
        ability: 'wis',
        dcSource: SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
      }),
    ).toEqual({
      kind: 'saving-throw',
      ability: 'wis',
      dcSource: SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
    })
  })
})
