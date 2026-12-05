import { describe, expect, it, vi } from 'vitest'

import * as contracts from '@rpg/contracts'
import { CUSTOM_CONFIGURATION_LABEL, getPresetFamilyOffer, getPresetFamily } from '@rpg/contracts'

import {
  acquisitionSelectionFromItemId,
  buildPresetFamilyNestedOption,
  buildPresetFamilyZeroPresetLeaf,
  createDraftRowFromAcquisitionId,
  familyAcquisitionItemId,
  parseFamilyAcquisitionItemId,
  resolvePresetFamilyAcquisitionSelection,
} from './preset-family-acquisition.lib'

describe('preset family acquisition ids', () => {
  it('round-trips generic and preset leaves', () => {
    const generic = familyAcquisitionItemId(
      { namespace: 'monster-action', definitionId: 'save', familyId: 'breath-weapon' },
      'generic',
    )
    const preset = familyAcquisitionItemId(
      { namespace: 'monster-action', definitionId: 'save', familyId: 'breath-weapon' },
      { presetId: 'fire-breath' },
    )
    expect(parseFamilyAcquisitionItemId(generic)).toEqual({
      namespace: 'monster-action',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: true,
    })
    expect(parseFamilyAcquisitionItemId(preset)).toEqual({
      namespace: 'monster-action',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    expect(acquisitionSelectionFromItemId(generic)?.payload.familyId).toBe('breath-weapon')
    expect(acquisitionSelectionFromItemId(preset)?.payload.recognizedPresetId).toBe('fire-breath')
  })

  it('resolves monster trait families from the registry', () => {
    const selection = resolvePresetFamilyAcquisitionSelection(
      { namespace: 'creature-trait', definitionId: 'damage-aura', familyId: 'damage-aura' },
      {
        presetId: 'fire-aura',
      },
    )
    expect(selection?.payload.familyId).toBe('damage-aura')
    expect(selection?.payload.recognizedPresetId).toBe('fire-aura')
  })

  it('creates family drafts without a second builder', () => {
    const draft = createDraftRowFromAcquisitionId(
      familyAcquisitionItemId(
        { namespace: 'monster-action', definitionId: 'natural-weapon', familyId: 'natural-attack' },
        { presetId: 'bite' },
      ),
      'bite-row',
    )
    expect(draft).toMatchObject({
      id: 'bite-row',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    })
    const detached = createDraftRowFromAcquisitionId(
      familyAcquisitionItemId(
        { namespace: 'monster-action', definitionId: 'natural-weapon', familyId: 'natural-attack' },
        'generic',
      ),
      'generic-row',
    )
    expect(detached).toMatchObject({ id: 'generic-row', familyId: 'natural-attack' })
    expect(detached).not.toHaveProperty('recognizedPresetId')
  })
})

describe('empty and nested presentations for one family id', () => {
  it('keeps generic leaf id and draft across zero-preset and nested shapes', () => {
    const probeFamilyId = 'breath-weapon'
    const breathFamily = getPresetFamilyOffer('monster-action', 'save', probeFamilyId)
    if (!breathFamily) throw new Error('expected breath-weapon family')
    const registration = getPresetFamily('monster-action', 'save', probeFamilyId)
    if (!registration) throw new Error('expected breath-weapon registration')

    const emptyRegistration = {
      ...registration,
      presets: [] as typeof registration.presets,
    }
    const withPresetRegistration = {
      ...registration,
      presets: [
        {
          id: 'probe-preset',
          label: 'Probe Preset',
          publishConfig: {},
        },
      ],
    }

    const genericId = familyAcquisitionItemId(
      { namespace: 'monster-action', definitionId: 'save', familyId: probeFamilyId },
      'generic',
    )
    const emptySpy = vi.spyOn(contracts, 'getPresetFamily').mockReturnValue(emptyRegistration)
    const emptyLeaf = buildPresetFamilyZeroPresetLeaf({
      family: breathFamily,
      groupId: 'structured',
    })
    expect(emptyLeaf?.id).toBe(genericId)
    const emptyDraft = acquisitionSelectionFromItemId(genericId)?.createDraft('probe-row')
    emptySpy.mockRestore()

    const nestedSpy = vi.spyOn(contracts, 'getPresetFamily').mockReturnValue(withPresetRegistration)
    const nested = buildPresetFamilyNestedOption({
      family: breathFamily,
      groupId: 'structured',
    })
    const nestedGeneric = nested?.children.find((child) => child.id === genericId)
    expect(nestedGeneric?.id).toBe(genericId)
    const nestedDraft = acquisitionSelectionFromItemId(genericId)?.createDraft('probe-row')
    nestedSpy.mockRestore()

    const restoredSpy = vi.spyOn(contracts, 'getPresetFamily').mockReturnValue(emptyRegistration)
    const restoredLeaf = buildPresetFamilyZeroPresetLeaf({
      family: breathFamily,
      groupId: 'structured',
    })
    restoredSpy.mockRestore()

    expect(nestedDraft).toEqual(emptyDraft)
    expect(restoredLeaf?.id).toBe(genericId)
    expect(restoredLeaf?.id).toBe(emptyLeaf?.id)
  })
})

describe('buildPresetFamilyZeroPresetLeaf', () => {
  it('emits a root leaf when a family registers no presets', () => {
    const breathFamily = getPresetFamilyOffer('monster-action', 'save', 'breath-weapon')
    if (!breathFamily) throw new Error('expected breath-weapon family')
    const registrationSpy = vi.spyOn(contracts, 'getPresetFamily').mockReturnValue({
      id: 'breath-weapon',
      label: 'Breath Weapon',
      generic: {
        description: 'Choose damage and shape.',
        draftConfig: {},
      },
      presets: [],
    })

    const leaf = buildPresetFamilyZeroPresetLeaf({ family: breathFamily, groupId: 'structured' })
    expect(leaf?.id).toBe(
      familyAcquisitionItemId(
        { namespace: 'monster-action', definitionId: 'save', familyId: 'breath-weapon' },
        'generic',
      ),
    )
    expect(
      buildPresetFamilyNestedOption({ family: breathFamily, groupId: 'structured' }),
    ).toBeUndefined()

    registrationSpy.mockRestore()
  })
})

describe('buildPresetFamilyNestedOption', () => {
  it('requires a generic child on every family', () => {
    const lightSensitivityFamily = getPresetFamilyOffer(
      'creature-trait',
      'light-sensitivity',
      'light-sensitivity',
    )
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const registration = getPresetFamily('creature-trait', 'light-sensitivity', 'light-sensitivity')
    if (!registration) throw new Error('expected light-sensitivity registration')
    const family = buildPresetFamilyNestedOption({
      family: lightSensitivityFamily,
      groupId: 'templates',
    })
    if (!family) throw new Error('expected light sensitivity family option')
    expect(family.children[0]?.label).toBe(CUSTOM_CONFIGURATION_LABEL)
    expect(
      family.children[0]?.description?.status === 'ready'
        ? family.children[0].description.text
        : undefined,
    ).toBe(registration.generic.description)
  })
})

describe('buildPresetFamilyNestedOption preset children', () => {
  it('labels the generic leaf consistently', () => {
    const lightSensitivityFamily = getPresetFamilyOffer(
      'creature-trait',
      'light-sensitivity',
      'light-sensitivity',
    )
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const family = buildPresetFamilyNestedOption({
      family: lightSensitivityFamily,
      groupId: 'templates',
    })
    if (!family) throw new Error('expected family option')
    expect(family.children[0]).toMatchObject({
      label: CUSTOM_CONFIGURATION_LABEL,
      externalLabel: lightSensitivityFamily.label,
      searchTerms: expect.arrayContaining([CUSTOM_CONFIGURATION_LABEL]),
    })
    expect(family.children[0]).not.toHaveProperty('classification')
    const sunlight = family.children.find(
      (row) =>
        row.id ===
        familyAcquisitionItemId(
          {
            namespace: 'creature-trait',
            definitionId: 'light-sensitivity',
            familyId: 'light-sensitivity',
          },
          { presetId: 'sunlight-sensitivity' },
        ),
    )
    expect(sunlight?.label).toBe('Sunlight Sensitivity')
    expect(sunlight?.description?.status === 'ready' ? sunlight.description.text : undefined).toBe(
      'Disadvantage on attacks and checks in sunlight.',
    )
  })

  it('projects every registered preset without a caller subset', () => {
    const breathFamily = getPresetFamilyOffer('monster-action', 'save', 'breath-weapon')
    if (!breathFamily) throw new Error('expected breath-weapon family')
    const registration = getPresetFamily('monster-action', 'save', 'breath-weapon')
    if (!registration) throw new Error('expected breath-weapon registration')
    const presetIds = registration.presets.map((row) => row.id)
    const family = buildPresetFamilyNestedOption({
      family: breathFamily,
      groupId: 'structured',
    })
    if (!family) throw new Error('expected family option')
    expect(family.children).toHaveLength(presetIds.length + 1)
    const fireBreath = family.children.find(
      (row) =>
        row.id ===
        familyAcquisitionItemId(
          { namespace: 'monster-action', definitionId: 'save', familyId: 'breath-weapon' },
          { presetId: 'fire-breath' },
        ),
    )
    expect(
      fireBreath?.description?.status === 'ready' ? fireBreath.description.text : undefined,
    ).toBe('Exhale fire in a cone; DEX save for damage.')
    expect(
      fireBreath?.description?.status === 'ready' ? fireBreath.description.text : undefined,
    ).not.toBe(registration.generic.description)
  })

  it('omits description when the preset registration has none', () => {
    const lightSensitivityFamily = getPresetFamilyOffer(
      'creature-trait',
      'light-sensitivity',
      'light-sensitivity',
    )
    if (!lightSensitivityFamily) throw new Error('expected light-sensitivity family')
    const registrationSpy = vi.spyOn(contracts, 'getPresetFamily').mockReturnValue({
      id: 'light-sensitivity',
      label: 'Light Sensitivity',
      generic: {
        description: 'Generic copy.',
        draftConfig: {},
      },
      presets: [{ id: 'bare', label: 'Bare Preset', publishConfig: {} }],
    })
    const family = buildPresetFamilyNestedOption({
      family: lightSensitivityFamily,
      groupId: 'templates',
    })
    if (!family) throw new Error('expected family option')
    expect(family.children[1]).toMatchObject({
      id: familyAcquisitionItemId(
        {
          namespace: 'creature-trait',
          definitionId: 'light-sensitivity',
          familyId: 'light-sensitivity',
        },
        { presetId: 'bare' },
      ),
    })
    expect(family.children[1]).not.toHaveProperty('description')
    registrationSpy.mockRestore()
  })
})
