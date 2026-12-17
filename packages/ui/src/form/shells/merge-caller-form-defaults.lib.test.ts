import { describe, expect, it } from 'vitest'

import { mergeCallerDefaultsIntoSynthesized } from './merge-caller-form-defaults.lib'

describe('mergeCallerDefaultsIntoSynthesized', () => {
  it('preserves synthesized defaults when caller omits or passes undefined', () => {
    const synthesized = {
      enabled: false,
      label: 'Synth',
      count: 0,
      empty: '',
      missing: null,
      list: [],
    }
    const caller = { enabled: undefined, note: undefined }

    expect(mergeCallerDefaultsIntoSynthesized(synthesized, caller)).toEqual(synthesized)
  })

  it('lets explicit caller values override synthesized defaults', () => {
    const synthesized = {
      enabled: true,
      label: 'Synth',
      count: 1,
      empty: 'x',
      missing: 'a',
      list: ['a'],
    }
    const caller = {
      enabled: false,
      label: '',
      count: 0,
      missing: null,
      list: [],
    }

    expect(mergeCallerDefaultsIntoSynthesized(synthesized, caller)).toEqual({
      enabled: false,
      label: '',
      count: 0,
      empty: 'x',
      missing: null,
      list: [],
    })
  })

  it('deep-merges nested objects without mutating caller input', () => {
    const synthesized = {
      spellcasting: { ability: 'int', prepared: false },
      tags: ['a'],
    }
    const caller = {
      spellcasting: { prepared: true, ability: undefined },
    }
    const callerSnapshot = structuredClone(caller)

    const merged = mergeCallerDefaultsIntoSynthesized(synthesized, caller)

    expect(merged).toEqual({
      spellcasting: { ability: 'int', prepared: true },
      tags: ['a'],
    })
    expect(caller).toEqual(callerSnapshot)
  })
})
