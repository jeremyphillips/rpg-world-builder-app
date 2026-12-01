import { describe, expect, it } from 'vitest'

import { registerFixedAreaSaveFamily } from './fixed-area-save-family'
import {
  monsterSaveTargetingBinding,
  traitPresetSaveTargetingBinding,
} from './save-targeting-binding'

describe('save targeting binding', () => {
  it('returns trait area-from-self bindings with save prefix and creature subject', () => {
    const binding = traitPresetSaveTargetingBinding()
    expect(binding).toMatchObject({
      prefix: 'save',
      areaMode: 'areaFromSelf',
      subjectNoun: 'creature',
      requirementPaths: ['save.occupantRequirements'],
      schemaPaths: ['areaOfEffect', 'occupantRequirements'],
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
    registerFixedAreaSaveFamily('probe-fixed-area-family')
    const binding = monsterSaveTargetingBinding({ familyId: 'probe-fixed-area-family' })
    expect(binding).toMatchObject({
      areaMode: 'areaFromSelf',
      requirementPaths: ['resolution.occupantRequirements'],
    })
  })
})
