import { describe, expect, it } from 'vitest'

import { CREATURE_TRAIT_SAVE_ITEM_ID } from '../creature-traits/creature-trait-add-menu'
import { familyAcquisitionItemId } from './preset-family-acquisition.lib'
import {
  resolveCreatureTraitAcquisitionSelection,
  speciesHostRowIdForAcquisitionSelection,
} from './creature-trait-acquisition-selection'

describe('resolveCreatureTraitAcquisitionSelection', () => {
  it('resolves family preset leaves for light sensitivity', () => {
    const id = familyAcquisitionItemId(
      {
        namespace: 'creature-trait',
        definitionId: 'light-sensitivity',
        familyId: 'light-sensitivity',
      },
      {
        presetId: 'sunlight-sensitivity',
      },
    )
    const selection = resolveCreatureTraitAcquisitionSelection(id, 'species')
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
    const selection = resolveCreatureTraitAcquisitionSelection(
      'template:magic-resistance',
      'species',
    )
    expect(selection?.payload.target).toEqual({
      definition: 'trait-template',
      templateId: 'magic-resistance',
    })
  })

  it('resolves flat monster preset ids', () => {
    const selection = resolveCreatureTraitAcquisitionSelection('preset:flyby', 'monster')
    expect(selection?.payload.target).toEqual({
      definition: 'monster-trait',
      definitionId: 'flyby',
    })
  })

  it('uses sense ids for species host rows on sense templates', () => {
    const selection = resolveCreatureTraitAcquisitionSelection(
      'template:sense-darkvision',
      'species',
    )
    if (!selection) throw new Error('expected selection')
    expect(speciesHostRowIdForAcquisitionSelection(selection)).toBe('darkvision')
  })

  it('returns undefined for host-handled custom and save ids', () => {
    expect(resolveCreatureTraitAcquisitionSelection('custom', 'species')).toBeUndefined()
    expect(
      resolveCreatureTraitAcquisitionSelection(CREATURE_TRAIT_SAVE_ITEM_ID, 'species'),
    ).toBeUndefined()
  })

  it('resolves monster family preset ids', () => {
    expect(
      resolveCreatureTraitAcquisitionSelection(
        'family:creature-trait:damage-aura:damage-aura:preset:fire-aura',
        'monster',
      )?.payload.familyId,
    ).toBe('damage-aura')
  })
  it('rejects scoped offers on a host that does not admit the definition', () => {
    expect(
      resolveCreatureTraitAcquisitionSelection(
        'family:creature-trait:damage-aura:damage-aura:preset:fire-aura',
        'species',
      ),
    ).toBeUndefined()
    expect(resolveCreatureTraitAcquisitionSelection('preset:flyby', 'species')).toBeUndefined()
    expect(
      resolveCreatureTraitAcquisitionSelection(
        'family:monster-action:save:breath-weapon:generic',
        'monster',
      ),
    ).toBeUndefined()
  })
})
