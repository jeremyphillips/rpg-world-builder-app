import { describe, expect, it } from 'vitest'

import {
  deepFillStructuralRow,
  repairStructuralFieldArrayRows,
} from '../master-detail-structural-repair.lib'

describe('deepFillStructuralRow', () => {
  it('fills missing and undefined keys without overwriting defined values', () => {
    const baseline = { name: 'A', level: 1, flags: { enabled: true }, tags: ['x'] }
    const live = { name: '', level: undefined, flags: { enabled: false }, tags: [] }
    expect(deepFillStructuralRow(baseline, live)).toEqual({
      name: '',
      level: 1,
      flags: { enabled: false },
      tags: [],
    })
  })

  it('recursively deep-fills nested objects without replacing them wholesale', () => {
    const baseline = { meta: { a: 1, b: 2 }, label: 'base' }
    const live = { meta: { a: 9 } }
    expect(deepFillStructuralRow(baseline, live)).toEqual({
      meta: { a: 9, b: 2 },
      label: 'base',
    })
  })

  it('preserves null and zero as explicit live values', () => {
    const baseline = { count: 5, note: 'x' }
    const live = { count: 0, note: null }
    expect(deepFillStructuralRow(baseline, live)).toEqual({ count: 0, note: null })
  })

  it('fills missing nested object keys from baseline', () => {
    const baseline = { limits: { max: 3 } }
    const live = {}
    expect(deepFillStructuralRow(baseline, live)).toEqual({ limits: { max: 3 } })
  })
})

describe('repairStructuralFieldArrayRows', () => {
  it('returns null when lengths differ', () => {
    expect(repairStructuralFieldArrayRows([{ a: 1 }], [])).toBeNull()
  })

  it('returns null when canonical equality already holds', () => {
    const rows = [{ name: 'A', level: 1 }]
    expect(repairStructuralFieldArrayRows(rows, rows)).toBeNull()
  })

  it('repairs rows without changing array length', () => {
    const baseline = [
      { name: 'A', mode: 'melee' },
      { name: 'B', mode: 'ranged' },
    ]
    const live = [{ name: 'A' }, { name: 'B' }]
    expect(repairStructuralFieldArrayRows(baseline, live)).toEqual(baseline)
  })
})
