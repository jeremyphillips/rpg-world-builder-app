import { describe, expect, it } from 'vitest'

import { CUSTOM_CONFIGURATION_LABEL } from '@rpg/contracts'

import {
  acquisitionSelectionFromItemId,
  buildPresetFamilyFlatOptions,
  buildPresetFamilyNestedOption,
  createDraftRowFromAcquisitionId,
  familyAcquisitionItemId,
  parseFamilyAcquisitionItemId,
} from './preset-family-acquisition.lib'
import { lightSensitivityFamily } from '@rpg/contracts'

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
