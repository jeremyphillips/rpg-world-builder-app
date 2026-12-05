import { describe, expect, it } from 'vitest'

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
    const binding = monsterSaveTargetingBinding({ familyId: 'breath-weapon' })
    expect(binding).toMatchObject({
      areaMode: 'areaFromSelf',
      requirementPaths: ['resolution.occupantRequirements'],
    })
  })
})
