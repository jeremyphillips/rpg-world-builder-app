import { describe, expect, it } from 'vitest'

import { CREATURE_TRAIT_SAVE_ITEM_ID } from '../creature-traits/creature-trait-add-menu'
import { familyAcquisitionItemId } from './preset-family-acquisition.lib'
import {
  resolveCreatureTraitAcquisitionSelection,
  speciesHostRowIdForAcquisitionSelection,
} from './creature-trait-acquisition-selection'

describe('resolveCreatureTraitAcquisitionSelection', () => {
  it('resolves family preset leaves for light sensitivity', () => {
    const id = familyAcquisitionItemId('light-sensitivity', {
      presetId: 'sunlight-sensitivity',
    })
    const selection = resolveCreatureTraitAcquisitionSelection(id)
    expect(selection?.payload).toMatchObject({
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
      target: { definition: 'trait-template', templateId: 'light-sensitivity' },
    })
    const draft = selection?.createDraft('row-1')
    expect(draft).toMatchObject({
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
  })

  it('resolves plain template ids', () => {
    const selection = resolveCreatureTraitAcquisitionSelection('template:magic-resistance')
    expect(selection?.payload.target).toEqual({
      definition: 'trait-template',
      templateId: 'magic-resistance',
    })
  })

  it('resolves flat monster preset ids', () => {
    const selection = resolveCreatureTraitAcquisitionSelection('preset:flyby')
    expect(selection?.payload.target).toEqual({
      definition: 'monster-trait',
      definitionId: 'flyby',
    })
  })

  it('uses sense ids for species host rows on sense templates', () => {
    const selection = resolveCreatureTraitAcquisitionSelection('template:sense-darkvision')
    if (!selection) throw new Error('expected selection')
    expect(speciesHostRowIdForAcquisitionSelection(selection)).toBe('darkvision')
  })

  it('returns undefined for host-handled custom and save ids', () => {
    expect(resolveCreatureTraitAcquisitionSelection('custom')).toBeUndefined()
    expect(resolveCreatureTraitAcquisitionSelection(CREATURE_TRAIT_SAVE_ITEM_ID)).toBeUndefined()
  })

  it('resolves monster family preset ids', () => {
    expect(
      resolveCreatureTraitAcquisitionSelection('family:damage-aura:preset:fire-aura')?.payload
        .familyId,
    ).toBe('damage-aura')
  })
})
