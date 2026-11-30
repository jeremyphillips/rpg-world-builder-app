import { describe, expect, it } from 'vitest'

import { CUSTOM_CONFIGURATION_LABEL, getRegisteredPresetFamilyHandle } from '@rpg/contracts'

import {
  acquisitionSelectionFromItemId,
  buildPresetFamilyFlatOptions,
  buildPresetFamilyNestedOption,
  createDraftRowFromAcquisitionId,
  familyAcquisitionItemId,
  parseFamilyAcquisitionItemId,
  resolvePresetFamilyAcquisitionSelection,
} from './preset-family-acquisition.lib'

describe('preset family acquisition ids', () => {
  it('round-trips generic and preset leaves', () => {
    const generic = familyAcquisitionItemId('breath-weapon', 'generic')
    const preset = familyAcquisitionItemId('breath-weapon', { presetId: 'fire-breath' })
    expect(parseFamilyAcquisitionItemId(generic)).toEqual({
      familyId: 'breath-weapon',
      generic: true,
    })
    expect(parseFamilyAcquisitionItemId(preset)).toEqual({
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    expect(acquisitionSelectionFromItemId(generic)?.payload.familyId).toBe('breath-weapon')
    expect(acquisitionSelectionFromItemId(preset)?.payload.recognizedPresetId).toBe('fire-breath')
  })

  it('resolves monster trait families from the registry', () => {
    const selection = resolvePresetFamilyAcquisitionSelection('damage-aura', {
      presetId: 'fire-aura',
    })
    expect(selection?.payload.familyId).toBe('damage-aura')
    expect(selection?.payload.recognizedPresetId).toBe('fire-aura')
  })

  it('creates family drafts without a second builder', () => {
    const draft = createDraftRowFromAcquisitionId(
      familyAcquisitionItemId('natural-attack', { presetId: 'bite' }),
      'bite-row',
    )
    expect(draft).toMatchObject({
      id: 'bite-row',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    })
    const detached = createDraftRowFromAcquisitionId(
      familyAcquisitionItemId('natural-attack', 'generic'),
      'generic-row',
    )
    expect(detached).toMatchObject({ id: 'generic-row', familyId: 'natural-attack' })
    expect(detached).not.toHaveProperty('recognizedPresetId')
  })
})

describe('buildPresetFamilyNestedOption', () => {
  it('requires a generic child on every family', () => {
    const lightSensitivityFamily = getRegisteredPresetFamilyHandle('light-sensitivity')
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const family = buildPresetFamilyNestedOption({
      family: lightSensitivityFamily,
      groupId: 'templates',
      genericDescription: 'Configure exposure.',
      presetDescription: 'Configure exposure.',
      presetIds: ['sunlight-sensitivity'],
    })
    expect(family.children[0]?.label).toBe(CUSTOM_CONFIGURATION_LABEL)
  })
})

describe('buildPresetFamilyFlatOptions', () => {
  it('labels the generic leaf consistently', () => {
    const lightSensitivityFamily = getRegisteredPresetFamilyHandle('light-sensitivity')
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const rows = buildPresetFamilyFlatOptions({
      family: lightSensitivityFamily,
      groupId: 'templates',
      genericDescription: 'Configure light exposure.',
      presetDescription: 'Configure light exposure.',
      presetIds: ['sunlight-sensitivity'],
    })
    expect(rows[0]).toMatchObject({
      label: CUSTOM_CONFIGURATION_LABEL,
      classification: lightSensitivityFamily.label,
    })
    expect(rows[1]?.label).toBe('Sunlight Sensitivity')
  })
})
