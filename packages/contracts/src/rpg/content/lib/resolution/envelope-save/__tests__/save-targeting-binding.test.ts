import { describe, expect, it } from 'vitest'

import '../../../../monster/action/presets/action-preset-family-registrations'
import '../../../../creature/registrations/monster-trait-preset-family-registrations'

import { registerSaveMechanicalDescriptors } from '../save-mechanical-descriptors-registration'

registerSaveMechanicalDescriptors()

import { registerSaveMechanicalDescriptor } from '../save-mechanical-descriptor'
import {
  deathBurstResolutionTargetingBinding,
  monsterSaveTargetingBinding,
} from '../save-targeting-binding'

describe('save targeting binding', () => {
  it('returns trait area-from-self bindings with resolution prefix and creature subject', () => {
    const binding = deathBurstResolutionTargetingBinding()
    expect(binding).toMatchObject({
      prefix: 'resolution',
      areaMode: 'areaFromSelf',
      subjectNoun: 'creature',
      requirementPaths: ['resolution.occupantRequirements'],
      schemaPaths: expect.arrayContaining(['areaOfEffect', 'occupantRequirements']),
    })
  })

  it('returns segmented monster bindings for unregistered families', () => {
    const binding = monsterSaveTargetingBinding({ familyId: undefined })
    expect(binding).toMatchObject({
      prefix: 'resolution',
      areaMode: 'segmented',
      subjectNoun: 'monster',
      requirementPaths: ['resolution.target.requirements', 'resolution.occupantRequirements'],
    })
  })

  it('returns area-from-self monster bindings for registered fixed-area families', () => {
    registerSaveMechanicalDescriptor({
      namespace: 'monster-action',
      definitionId: 'save',
      familyId: 'probe-fixed-area-family',
      presentation: 'envelope',
      targeting: 'area-from-self',
      effects: 'damage-only',
      bindingPrefix: 'resolution',
      subjectNoun: 'monster',
    })
    const binding = monsterSaveTargetingBinding({ familyId: 'probe-fixed-area-family' })
    expect(binding).toMatchObject({
      areaMode: 'areaFromSelf',
      requirementPaths: ['resolution.occupantRequirements'],
    })
  })
})
