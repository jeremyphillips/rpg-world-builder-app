import { describe, expect, it } from 'vitest'

import type { SaveMechanicalDescriptorNamespace } from '../save-mechanical-descriptor'
import { getSaveMechanicalDescriptor } from '../save-mechanical-descriptor'
import { registerSaveMechanicalDescriptors } from '../save-mechanical-descriptors-registration'
import {
  deathBurstResolutionTargetingBinding,
  monsterSaveTargetingBinding,
} from '../save-targeting-binding'

const REGISTERED_SAVE_DESCRIPTOR_KEYS = [
  { namespace: 'monster-action', definitionId: 'save' },
  { namespace: 'monster-action', definitionId: 'save', familyId: 'breath-weapon' },
  { namespace: 'creature-trait', definitionId: 'save' },
  { namespace: 'creature-trait', definitionId: 'death-burst', familyId: 'death-burst' },
  { namespace: 'creature-trait', definitionId: 'fear-aura' },
  { namespace: 'creature-trait', definitionId: 'stench' },
] as const satisfies readonly {
  namespace: SaveMechanicalDescriptorNamespace
  definitionId: string
  familyId?: string
}[]

describe('save mechanical descriptors registration', () => {
  it('registers area-from-self bindings for death burst and breath families', () => {
    registerSaveMechanicalDescriptors()
    expect(deathBurstResolutionTargetingBinding().areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: 'breath-weapon' }).areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: undefined }).areaMode).toBe('segmented')
  })

  it('does not register prose presentation on any save mechanical descriptor', () => {
    registerSaveMechanicalDescriptors()
    for (const key of REGISTERED_SAVE_DESCRIPTOR_KEYS) {
      const descriptor = getSaveMechanicalDescriptor(key)
      expect(descriptor, JSON.stringify(key)).toBeDefined()
      expect(descriptor?.presentation).not.toBe('prose')
    }
  })
})
