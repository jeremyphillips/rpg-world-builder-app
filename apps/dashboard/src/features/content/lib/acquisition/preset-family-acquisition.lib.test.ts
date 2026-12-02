import { describe, expect, it, vi } from 'vitest'

import * as contracts from '@rpg/contracts'
import {
  CUSTOM_CONFIGURATION_LABEL,
  getRegisteredPresetFamilyHandle,
  getRegisteredPresetFamilyRegistration,
} from '@rpg/contracts'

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
    const registration = getRegisteredPresetFamilyRegistration('light-sensitivity')
    if (!registration) throw new Error('expected light-sensitivity registration')
    const family = buildPresetFamilyNestedOption({
      family: lightSensitivityFamily,
      groupId: 'templates',
      presetIds: ['sunlight-sensitivity'],
    })
    expect(family.children[0]?.label).toBe(CUSTOM_CONFIGURATION_LABEL)
    expect(
      family.children[0]?.description?.status === 'ready'
        ? family.children[0].description.text
        : undefined,
    ).toBe(registration.generic.description)
  })
})

describe('buildPresetFamilyFlatOptions', () => {
  it('labels the generic leaf consistently', () => {
    const lightSensitivityFamily = getRegisteredPresetFamilyHandle('light-sensitivity')
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const rows = buildPresetFamilyFlatOptions({
      family: lightSensitivityFamily,
      groupId: 'templates',
      presetIds: ['sunlight-sensitivity'],
    })
    expect(rows[0]).toMatchObject({
      label: CUSTOM_CONFIGURATION_LABEL,
      externalLabel: lightSensitivityFamily.label,
      searchTerms: expect.arrayContaining([CUSTOM_CONFIGURATION_LABEL]),
    })
    expect(rows[0]).not.toHaveProperty('classification')
    expect(rows[1]?.label).toBe('Sunlight Sensitivity')
    expect(rows[1]?.description?.status === 'ready' ? rows[1].description.text : undefined).toBe(
      'Disadvantage on attacks and checks in sunlight.',
    )
  })

  it('projects preset descriptions without inheriting the family generic sentence', () => {
    const breathFamily = getRegisteredPresetFamilyHandle('breath-weapon')
    if (!breathFamily) throw new Error('expected breath-weapon family')
    const registration = getRegisteredPresetFamilyRegistration('breath-weapon')
    if (!registration) throw new Error('expected breath-weapon registration')
    const presetIds = registration.presets.map((row) => row.id)
    expect(presetIds).toEqual([
      'fire-breath',
      'lightning-breath',
      'acid-breath',
      'cold-breath',
      'poison-breath',
      'steam-breath',
      'blinding-breath',
      'petrifying-breath',
      'sleep-breath',
      'paralyzing-breath',
      'repulsion-breath',
      'slowing-breath',
      'weakening-breath',
    ])
    const rows = buildPresetFamilyFlatOptions({
      family: breathFamily,
      groupId: 'structured',
      presetIds,
    })
    expect(rows).toHaveLength(presetIds.length + 1)
    const fireBreath = rows.find(
      (row) => row.id === familyAcquisitionItemId('breath-weapon', { presetId: 'fire-breath' }),
    )
    expect(
      fireBreath?.description?.status === 'ready' ? fireBreath.description.text : undefined,
    ).toBe('Exhale fire in a cone; DEX save for damage.')
    expect(fireBreath?.description?.text).not.toBe(registration.generic.description)
  })

  it('omits description when the preset registration has none', () => {
    const lightSensitivityFamily = getRegisteredPresetFamilyHandle('light-sensitivity')
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const registrationSpy = vi
      .spyOn(contracts, 'getRegisteredPresetFamilyRegistration')
      .mockReturnValue({
        id: 'light-sensitivity',
        label: 'Light Sensitivity',
        generic: {
          description: 'Generic copy.',
          draftConfig: {},
        },
        presets: [{ id: 'bare', label: 'Bare Preset', publishConfig: {} }],
      })
    const rows = buildPresetFamilyFlatOptions({
      family: lightSensitivityFamily,
      groupId: 'templates',
      presetIds: ['bare'],
    })
    expect(rows[1]).toMatchObject({
      id: familyAcquisitionItemId('light-sensitivity', { presetId: 'bare' }),
    })
    expect(rows[1]).not.toHaveProperty('description')
    registrationSpy.mockRestore()
  })
})
