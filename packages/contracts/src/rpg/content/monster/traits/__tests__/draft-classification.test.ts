import { describe, expect, it } from 'vitest'

import { classifyMonsterTraitDraftRow } from '../../../monster'

describe('classifyMonsterTraitDraftRow', () => {
  it('classifies preset draft members for facing', () => {
    expect(classifyMonsterTraitDraftRow({ id: 'fly', definitionId: 'flyby' })).toEqual({
      status: 'facing',
      branch: 'preset',
      row: { id: 'fly', definitionId: 'flyby' },
    })
  })

  it('classifies custom drafts as inapplicable without description', () => {
    expect(classifyMonsterTraitDraftRow({ id: 'notes', kind: 'custom', description: '' })).toEqual({
      status: 'inapplicable',
      row: { id: 'notes', kind: 'custom', description: '' },
    })
  })

  it('classifies a new custom draft with an empty name for facing', () => {
    expect(
      classifyMonsterTraitDraftRow({ id: 'new', kind: 'custom', name: '', description: '' }),
    ).toEqual({
      status: 'inapplicable',
      row: { id: 'new', kind: 'custom', description: '' },
    })
  })

  it('classifies template drafts for facing', () => {
    expect(
      classifyMonsterTraitDraftRow({
        id: 'lr',
        kind: 'template',
        templateId: 'legendary-resistance',
      }),
    ).toMatchObject({ status: 'facing', branch: 'template' })
  })

  it('classifies authored save traits for facing', () => {
    expect(
      classifyMonsterTraitDraftRow({
        id: 'stench',
        kind: 'save',
        name: 'Stench',
        resolution: {
          selectionMode: 'self',
          method: { kind: 'saving-throw', ability: 'con' },
          effects: [],
          outcomes: [],
        },
      }),
    ).toEqual({
      status: 'facing',
      branch: 'save',
      row: expect.objectContaining({ id: 'stench', kind: 'save' }),
    })
  })

  it('rejects rows that only match after normalizeContentTrait', () => {
    expect(
      classifyMonsterTraitDraftRow({ id: 'orphan', name: 'Mystery', description: '<p>Text</p>' }),
    ).toEqual({ status: 'invalid' })
  })
})
