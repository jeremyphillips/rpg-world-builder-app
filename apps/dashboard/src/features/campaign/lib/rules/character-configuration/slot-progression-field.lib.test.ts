import { describe, expect, it } from 'vitest'
import {
  formatFieldMessage,
  getSlotProgressionKindLabel,
  type SlotProgression,
} from '@rpg/contracts'
import { loadSpellcastingProgressionSeed } from '@rpg/catalog/spellcasting-progressions'

import {
  SLOT_PROGRESSION_PREVIEW_HINT_BY_EXTENSION,
  slotProgressionsStructurallyEqual,
} from '@rpg/contracts'

import { resolveSpellcastingProgressionFormState } from './spellcasting-progression-form-values'
import {
  allocateCustomSlotProgressionId,
  applySlotProgressionDraft,
  buildLeveledSlotProgressionDraft,
  buildPactSlotProgressionDraft,
  buildSlotProgressionDraft,
  buildSlotProgressionHostConfig,
  createCustomSlotProgression,
  createSlotProgressionBuilderSession,
  defaultSlotProgressionRecovery,
  formatSlotProgressionCoverageCaption,
  mapLeveledSlotProgressionDraftToRows,
  mapSlotProgressionDraftToRows,
  resolveLeveledSlotFixedColumns,
  resolvePactSlotFixedColumns,
  validateLeveledSlotProgressionDraft,
  validatePactSlotProgressionDraft,
} from './slot-progression-field.lib'

const FULL_CASTER = loadSpellcastingProgressionSeed('srd-cc-5.2.1').slotProgressions.find(
  (entry) => entry.id === 'full-caster',
)!
const PACT_MAGIC = loadSpellcastingProgressionSeed('srd-cc-5.2.1').slotProgressions.find(
  (entry) => entry.id === 'pact-magic',
)!

describe('allocateCustomSlotProgressionId', () => {
  it('returns a custom: id that is not already in the provided set', () => {
    const existing = ['full-caster', 'custom:existing-id']
    const id = allocateCustomSlotProgressionId(existing)

    expect(id.startsWith('custom:')).toBe(true)
    expect(existing).not.toContain(id)
  })
})

describe('resolveLeveledSlotFixedColumns', () => {
  it('derives nine spell slot level columns with semantic keys', () => {
    const columns = resolveLeveledSlotFixedColumns()

    expect(columns).toHaveLength(9)
    expect(columns[0]).toMatchObject({ semanticKey: 'slot-level-1', label: '1st' })
    expect(columns[8]).toMatchObject({ semanticKey: 'slot-level-9', label: '9th' })
  })
})

describe('resolvePactSlotFixedColumns', () => {
  it('derives pact slot count and slot level columns', () => {
    expect(resolvePactSlotFixedColumns()).toEqual([
      expect.objectContaining({ semanticKey: 'pact-slot-count', label: 'Slots' }),
      expect.objectContaining({ semanticKey: 'pact-slot-level', label: 'Slot level' }),
    ])
  })
})

describe('validateLeveledSlotProgressionDraft', () => {
  it('accepts a canonical full-caster seed draft', () => {
    const draft = buildLeveledSlotProgressionDraft({
      label: getSlotProgressionKindLabel('full-caster'),
      effectiveMaxLevel: 20,
      seedRows: FULL_CASTER.kind === 'leveled' ? FULL_CASTER.rows : [],
    })

    expect(validateLeveledSlotProgressionDraft(draft)).toEqual({ valid: true })
  })

  it('surfaces exact row and slot column copy for decreasing slot counts', () => {
    const draft = buildLeveledSlotProgressionDraft({
      label: getSlotProgressionKindLabel('full-caster'),
      effectiveMaxLevel: 20,
      seedRows: FULL_CASTER.kind === 'leveled' ? FULL_CASTER.rows : [],
    })

    const level8RowIndex = draft.rows.findIndex((row) => row.level === '8')
    const secondSlotColumnKey = draft.columns[1]?.key
    expect(level8RowIndex).toBeGreaterThanOrEqual(0)
    expect(secondSlotColumnKey).toBeDefined()

    draft.rows[level8RowIndex] = {
      ...draft.rows[level8RowIndex]!,
      cells: {
        ...draft.rows[level8RowIndex]!.cells,
        [secondSlotColumnKey!]: '2',
      },
    }

    const result = validateLeveledSlotProgressionDraft(draft)
    expect(result.valid).toBe(false)
    if (result.valid) return

    expect(result.errors[0]?.path).toBe(`rows.${level8RowIndex}.cells.${secondSlotColumnKey}`)
    expect(formatFieldMessage(result.errors[0]!.message)).toBe(
      'Level 8 · 2nd — slot count cannot decrease from 3 to 2.',
    )
  })
})

describe('validatePactSlotProgressionDraft', () => {
  it('accepts a canonical pact magic seed draft', () => {
    const draft = buildPactSlotProgressionDraft({
      label: 'Pact magic',
      effectiveMaxLevel: 20,
      seedRows: PACT_MAGIC.kind === 'pact' ? PACT_MAGIC.rows : [],
    })

    expect(validatePactSlotProgressionDraft(draft)).toEqual({ valid: true })
  })

  it('maps pact slot count decreases to the slot count column', () => {
    const draft = buildPactSlotProgressionDraft({
      label: 'Pact magic',
      effectiveMaxLevel: 20,
      seedRows: PACT_MAGIC.kind === 'pact' ? PACT_MAGIC.rows : [],
    })

    const level17RowIndex = draft.rows.findIndex((row) => row.level === '17')
    expect(level17RowIndex).toBeGreaterThanOrEqual(0)

    draft.rows[level17RowIndex] = {
      ...draft.rows[level17RowIndex]!,
      cells: {
        ...draft.rows[level17RowIndex]!.cells,
        'pact-slot-count': '2',
      },
    }

    const result = validatePactSlotProgressionDraft(draft)
    expect(result.valid).toBe(false)
    if (result.valid) return

    expect(result.errors[0]?.path).toBe(`rows.${level17RowIndex}.cells.pact-slot-count`)
    expect(formatFieldMessage(result.errors[0]!.message)).toBe(
      'Level 17 · pact slots — slot count cannot decrease from 3 to 2.',
    )
  })
})

describe('mapLeveledSlotProgressionDraftToRows', () => {
  it('persists explicit single-zero grants from draft cells', () => {
    const draft = buildLeveledSlotProgressionDraft({
      label: 'Demo',
      effectiveMaxLevel: 3,
    })
    draft.authoredLevels = [2]
    draft.rows[1] = {
      ...draft.rows[1]!,
      cells: { ...draft.rows[1]!.cells, 'slot-level-1': '0' },
    }

    expect(mapLeveledSlotProgressionDraftToRows(draft)).toEqual([{ level: 2, slots: [0] }])
  })

  it('normalizes trailing zero slot columns on save mapping', () => {
    const draft = buildLeveledSlotProgressionDraft({
      label: getSlotProgressionKindLabel('full-caster'),
      effectiveMaxLevel: 3,
      seedRows: [{ level: 1, slots: [2] }],
    })

    const firstSlotKey = draft.columns[0]?.key
    expect(firstSlotKey).toBeDefined()

    draft.rows[0] = {
      ...draft.rows[0]!,
      cells: {
        ...draft.rows[0]!.cells,
        [firstSlotKey!]: '2',
        'slot-level-2': '0',
        'slot-level-3': '0',
      },
    }
    draft.authoredLevels = [1]

    expect(mapLeveledSlotProgressionDraftToRows(draft)[0]).toEqual({ level: 1, slots: [2] })
  })
})

describe('applySlotProgressionDraft and draft round-trip', () => {
  it('maps only authored sparse levels from draft rows', () => {
    const session = createSlotProgressionBuilderSession({
      progression: {
        id: 'custom:demo',
        label: 'Demo',
        kind: 'leveled',
        extension: 'carryForward',
        recovery: { minimumRest: 'long' },
        rows: [],
      },
      frozenEffectiveMaxLevel: 5,
      maxCharacterLevel: 20,
    })
    const draft = buildLeveledSlotProgressionDraft({
      label: 'Demo',
      effectiveMaxLevel: 5,
    })
    draft.authoredLevels = [1, 3]
    draft.rows[0] = {
      ...draft.rows[0]!,
      cells: { ...draft.rows[0]!.cells, 'slot-level-1': '2' },
    }
    draft.rows[2] = {
      ...draft.rows[2]!,
      cells: { ...draft.rows[2]!.cells, 'slot-level-1': '3' },
    }

    expect(mapSlotProgressionDraftToRows(session.progression, draft)).toEqual([
      { level: 1, slots: [2] },
      { level: 3, slots: [3] },
    ])

    const applied = applySlotProgressionDraft(session.progression, draft, session)
    expect(applied.rows).toEqual([
      { level: 1, slots: [2] },
      { level: 3, slots: [3] },
    ])
  })

  it('round-trips an authored explicit zero through apply and draft rebuild', () => {
    const session = createSlotProgressionBuilderSession({
      progression: {
        id: 'custom:demo',
        label: 'Demo',
        kind: 'leveled',
        extension: 'carryForward',
        recovery: { minimumRest: 'long' },
        rows: [],
      },
      frozenEffectiveMaxLevel: 5,
      maxCharacterLevel: 20,
    })
    const draft = buildLeveledSlotProgressionDraft({
      label: 'Demo',
      effectiveMaxLevel: 5,
    })
    draft.authoredLevels = [2]
    draft.rows[1] = {
      ...draft.rows[1]!,
      cells: { ...draft.rows[1]!.cells, 'slot-level-1': '0' },
    }

    const applied = applySlotProgressionDraft(session.progression, draft, session)
    expect(applied.rows).toEqual([{ level: 2, slots: [0] }])

    const reopened = buildSlotProgressionDraft(applied, {
      frozenEffectiveMaxLevel: 5,
      maxCharacterLevel: 20,
    })
    expect(reopened.authoredLevels).toEqual([2])
    expect(reopened.rows[1]?.cells['slot-level-1']).toBe('0')
  })
})

describe('buildSlotProgressionHostConfig', () => {
  it('exposes carry-forward preview copy and applies override/revert mutations', () => {
    const progression = {
      id: 'custom:demo',
      label: 'Demo',
      kind: 'leveled' as const,
      extension: 'carryForward' as const,
      recovery: { minimumRest: 'long' as const },
      rows: [{ level: 1, slots: [2] }],
    }
    const session = createSlotProgressionBuilderSession({
      progression,
      frozenEffectiveMaxLevel: 3,
      maxCharacterLevel: 20,
    })
    const config = buildSlotProgressionHostConfig(session)
    expect(config.previewHint).toBe(SLOT_PROGRESSION_PREVIEW_HINT_BY_EXTENSION.carryForward)

    const draft = buildSlotProgressionDraft(progression, {
      frozenEffectiveMaxLevel: 3,
      maxCharacterLevel: 20,
    })
    const level2RowIndex = draft.rows.findIndex((row) => row.level === '2')
    expect(level2RowIndex).toBeGreaterThanOrEqual(0)

    const overrideMutation = config.resolveRowRestoreMutation?.({
      draft,
      rowIndex: level2RowIndex,
      level: 2,
      restoreAction: { kind: 'override', ariaLabel: '', tooltip: '' },
    })
    expect(overrideMutation).toEqual({
      authoredLevels: [1, 2],
      cells: expect.objectContaining({ 'slot-level-1': '2' }),
    })

    const authoredDraft = {
      ...draft,
      authoredLevels: [1, 2],
      rows: draft.rows.map((row, index) =>
        index === level2RowIndex ? { ...row, cells: { ...row.cells, 'slot-level-1': '4' } } : row,
      ),
    }

    const revertMutation = config.resolveRowRestoreMutation?.({
      draft: authoredDraft,
      rowIndex: level2RowIndex,
      level: 2,
      restoreAction: { kind: 'revert', ariaLabel: '', tooltip: '' },
    })
    expect(revertMutation).toEqual({
      authoredLevels: [1],
      cells: Object.fromEntries(draft.columns.map((column) => [column.key, ''])),
    })
  })

  it('surfaces inherited slot placeholders for read-only rows via cell presentation', () => {
    const progression = {
      id: 'custom:demo',
      label: 'Demo',
      kind: 'leveled' as const,
      extension: 'carryForward' as const,
      recovery: { minimumRest: 'long' as const },
      rows: [{ level: 1, slots: [2] }],
    }
    const session = createSlotProgressionBuilderSession({
      progression,
      frozenEffectiveMaxLevel: 3,
      maxCharacterLevel: 20,
    })
    const config = buildSlotProgressionHostConfig(session)
    const draft = buildSlotProgressionDraft(progression, {
      frozenEffectiveMaxLevel: 3,
      maxCharacterLevel: 20,
    })
    const level2RowIndex = draft.rows.findIndex((row) => row.level === '2')

    const presentation = config.resolveCellPresentation?.({
      draft,
      rowIndex: level2RowIndex,
      level: 2,
      columnKey: 'slot-level-1',
      draftValue: '',
    })
    expect(presentation).toEqual({ readOnly: true, placeholder: '2' })
  })
})

describe('formatSlotProgressionCoverageCaption', () => {
  type LeveledSlotProgression = Extract<SlotProgression, { kind: 'leveled' }>

  it('omits caption when authored rows reach the effective cap', () => {
    const progression: LeveledSlotProgression = {
      ...(FULL_CASTER as LeveledSlotProgression),
      rows: [{ level: 20, slots: [4] }],
    }
    expect(formatSlotProgressionCoverageCaption(progression, 20)).toBeUndefined()
  })

  it('describes carry-forward tail coverage', () => {
    const progression: LeveledSlotProgression = {
      ...createCustomSlotProgression({ id: 'custom:cf', label: 'CF', kind: 'leveled' }),
      rows: [{ level: 5, slots: [4, 3] }],
    }
    expect(formatSlotProgressionCoverageCaption(progression, 20)).toBe('Levels 6–20 use level 5')
  })

  it('describes zero-extension tail coverage and empty authorship', () => {
    const zeroExtension: LeveledSlotProgression = {
      ...createCustomSlotProgression({ id: 'custom:zero', label: 'Zero', kind: 'leveled' }),
      extension: 'zero',
      rows: [{ level: 4, slots: [2] }],
    }
    expect(formatSlotProgressionCoverageCaption(zeroExtension, 20)).toBe(
      'Levels 5–20 have no slots',
    )
    expect(formatSlotProgressionCoverageCaption({ ...zeroExtension, rows: [] }, 20)).toBe(
      'Levels 1–20 have no slots',
    )
  })

  it('describes explicit tail coverage and empty authorship', () => {
    const explicit: LeveledSlotProgression = {
      ...createCustomSlotProgression({ id: 'custom:ex', label: 'Ex', kind: 'leveled' }),
      extension: 'explicit',
      rows: [{ level: 2, slots: [1] }],
    }
    expect(formatSlotProgressionCoverageCaption(explicit, 10)).toBe('Levels 3–10 need slots')
    expect(formatSlotProgressionCoverageCaption({ ...explicit, rows: [] }, 10)).toBe(
      'Levels 1–10 need slots',
    )
  })
})

describe('slotProgressionsStructurallyEqual', () => {
  it('supports no-op parent writes when lists are unchanged', () => {
    const left = resolveSpellcastingProgressionFormState(undefined).slotProgressions
    const right = [...left]
    expect(slotProgressionsStructurallyEqual(left, right)).toBe(true)
  })

  it('reports equal when slot progression lists match', () => {
    const left = [createCustomSlotProgression({ id: 'custom:a', label: 'A', kind: 'leveled' })]
    const right = [createCustomSlotProgression({ id: 'custom:a', label: 'A', kind: 'leveled' })]
    expect(slotProgressionsStructurallyEqual(left, right)).toBe(true)
  })
})

describe('createCustomSlotProgression', () => {
  it('starts without authored rows', () => {
    expect(
      createCustomSlotProgression({
        id: 'custom:empty',
        label: 'Empty',
        kind: 'leveled',
      }).rows,
    ).toEqual([])
    expect(
      createCustomSlotProgression({
        id: 'custom:pact-empty',
        label: 'Empty pact',
        kind: 'pact',
      }).rows,
    ).toEqual([])
  })

  it('defaults recovery by progression kind', () => {
    expect(
      createCustomSlotProgression({
        id: 'custom:demo',
        label: 'Demo',
        kind: 'leveled',
      }).recovery,
    ).toEqual(defaultSlotProgressionRecovery('leveled'))

    expect(
      createCustomSlotProgression({
        id: 'custom:pact',
        label: 'Pact demo',
        kind: 'pact',
      }).recovery,
    ).toEqual(defaultSlotProgressionRecovery('pact'))
  })
})
