import { describe, expect, it } from 'vitest'

import '../mechanical-definition-registrations'
import {
  getRegisteredFlatPresetSelection,
  getRegisteredPresetFamilyHandle,
} from './preset-family-handle'

describe('getRegisteredPresetFamilyHandle', () => {
  it('resolves production families by family id across namespaces', () => {
    const naturalAttack = getRegisteredPresetFamilyHandle('natural-attack')
    expect(naturalAttack?.id).toBe('natural-attack')
    expect(naturalAttack?.preset('bite').payload.recognizedPresetId).toBe('bite')

    const damageAura = getRegisteredPresetFamilyHandle('damage-aura')
    expect(damageAura?.id).toBe('damage-aura')
    expect(damageAura?.preset('fire-aura').payload.recognizedPresetId).toBe('fire-aura')
  })

  it('returns undefined for unknown family ids', () => {
    expect(getRegisteredPresetFamilyHandle('not-a-family')).toBeUndefined()
  })
})

describe('getRegisteredFlatPresetSelection', () => {
  it('resolves flat presets such as constrict', () => {
    const selection = getRegisteredFlatPresetSelection('monster-action', 'save', 'constrict')
    expect(selection?.payload.recognizedPresetId).toBe('constrict')
    expect(selection?.payload.target).toMatchObject({ definition: 'monster-action', kind: 'save' })
  })

  it('returns undefined when the preset is not registered', () => {
    expect(
      getRegisteredFlatPresetSelection('monster-action', 'save', 'missing-flat-preset'),
    ).toBeUndefined()
  })
})
