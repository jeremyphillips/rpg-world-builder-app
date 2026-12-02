import { describe, expect, it } from 'vitest'

import { registerSaveMechanicalDescriptors } from './save-mechanical-descriptors-registration'
import {
  deathBurstResolutionTargetingBinding,
  monsterSaveTargetingBinding,
} from './save-targeting-binding'

describe('save mechanical descriptors registration', () => {
  it('registers area-from-self bindings for death burst and breath families', () => {
    registerSaveMechanicalDescriptors()
    expect(deathBurstResolutionTargetingBinding().areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: 'breath-weapon' }).areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: undefined }).areaMode).toBe('segmented')
  })
})
