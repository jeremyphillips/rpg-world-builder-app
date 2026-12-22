import { describe, expect, it } from 'vitest'

import {
  buildAuthoredLevelsFromProgressionRows,
  classifyPactCellDraftPair,
  mergeAuthoredSlotRowsWithDormant,
  normalizeAuthoredLeveledSlotRowFromDraft,
  normalizeAuthoredLeveledSlotStorage,
  parseSlotCountCellStrict,
  resolveSlotProgressionBuilderCap,
  slotProgressionsStructurallyEqual,
} from './slot-progression-editor'

describe('resolveSlotProgressionBuilderCap', () => {
  it('uses standard max when extended progression is disabled', () => {
    expect(
      resolveSlotProgressionBuilderCap({
        maxCharacterLevel: 20,
        extendedProgressionEnabled: false,
      }),
    ).toEqual({ ok: true, effectiveMaxLevel: 20 })
  })

  it('rejects missing extended max instead of substituting the standard cap', () => {
    expect(
      resolveSlotProgressionBuilderCap({
        maxCharacterLevel: 20,
        extendedProgressionEnabled: true,
        extendedMaxLevel: undefined,
        extendedTierName: 'Epic',
      }),
    ).toEqual({ ok: false })
  })
})

describe('sparse authored rows', () => {
  it('seeds authored levels from persisted rows including explicit zeros', () => {
    expect(
      buildAuthoredLevelsFromProgressionRows({
        id: 'custom:demo',
        label: 'Demo',
        kind: 'leveled',
        extension: 'carryForward',
        recovery: { minimumRest: 'long' },
        rows: [
          { level: 1, slots: [2] },
          { level: 5, slots: [0] },
        ],
      }),
    ).toEqual([1, 5])
  })

  it('keeps dormant rows above the frozen cap when merging apply output', () => {
    expect(
      mergeAuthoredSlotRowsWithDormant({
        progression: {
          id: 'custom:demo',
          label: 'Demo',
          kind: 'leveled',
          extension: 'carryForward',
          recovery: { minimumRest: 'long' },
          rows: [],
        },
        frozenCap: 20,
        authoredRows: [{ level: 1, slots: [2] }],
        dormantRows: [{ level: 22, slots: [4] }],
      }),
    ).toEqual([
      { level: 1, slots: [2] },
      { level: 22, slots: [4] },
    ])
  })
})

describe('authored leveled slot storage', () => {
  const columnKeys = Array.from({ length: 9 }, (_, index) => `slot-level-${index + 1}`)

  it('keeps explicit single-zero grants in storage shape', () => {
    expect(normalizeAuthoredLeveledSlotStorage([0])).toEqual([0])
    expect(
      normalizeAuthoredLeveledSlotRowFromDraft(5, columnKeys, { 'slot-level-1': '0' }),
    ).toEqual({ level: 5, slots: [0] })
  })

  it('still trims trailing zero columns when a positive grant precedes them', () => {
    expect(
      normalizeAuthoredLeveledSlotRowFromDraft(1, columnKeys, {
        'slot-level-1': '2',
        'slot-level-2': '0',
        'slot-level-3': '0',
      }),
    ).toEqual({ level: 1, slots: [2] })
  })
})

describe('slotProgressionsStructurallyEqual', () => {
  it('returns true for identical progression lists', () => {
    const progression = {
      id: 'custom:demo',
      label: 'Demo',
      kind: 'leveled' as const,
      extension: 'carryForward' as const,
      recovery: { minimumRest: 'long' as const },
      rows: [{ level: 1, slots: [2] }],
    }
    expect(slotProgressionsStructurallyEqual([progression], [{ ...progression }])).toBe(true)
  })
})

describe('cell parsing', () => {
  it('rejects invalid slot count drafts before coercion', () => {
    expect(parseSlotCountCellStrict('1.5')).toEqual({ kind: 'invalid' })
    expect(parseSlotCountCellStrict('-1')).toEqual({ kind: 'invalid' })
    expect(parseSlotCountCellStrict('')).toEqual({ kind: 'blank' })
    expect(parseSlotCountCellStrict('1,234')).toEqual({ kind: 'value', value: 1234 })
  })

  it('classifies pact zero pairs and incomplete drafts', () => {
    expect(classifyPactCellDraftPair('0', '0')).toBe('intentionalZero')
    expect(classifyPactCellDraftPair('2', '')).toBe('invalid')
  })
})
