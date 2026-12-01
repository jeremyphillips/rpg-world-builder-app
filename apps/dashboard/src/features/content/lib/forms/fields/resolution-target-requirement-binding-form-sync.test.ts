import { monsterSaveTargetingBinding, traitPresetSaveTargetingBinding } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { reconcileSaveTargetingBindingRequirementPaths } from './resolution-target-requirement-form-sync.lib'

describe('reconcileSaveTargetingBindingRequirementPaths', () => {
  it('reconciles only occupant requirements for fixed-area monster saves', () => {
    const binding = monsterSaveTargetingBinding({ familyId: 'breath-weapon' })
    const action = {
      kind: 'save',
      familyId: 'breath-weapon',
      resolution: {
        selectionMode: 'self',
        occupantRequirements: [
          { kind: 'condition', presence: 'has', ids: ['prone'], willing: true },
        ],
      },
    }

    expect(reconcileSaveTargetingBindingRequirementPaths(action, binding)).toEqual({
      kind: 'save',
      familyId: 'breath-weapon',
      resolution: {
        selectionMode: 'self',
        occupantRequirements: [{ kind: 'any-of', willing: true, conditionIds: ['prone'] }],
      },
    })
  })

  it('reconciles trait save occupant requirements from binding paths', () => {
    const binding = traitPresetSaveTargetingBinding()
    const trait = {
      definitionId: 'death-burst',
      save: {
        occupantRequirements: [{ kind: 'condition', presence: 'has', willing: true }],
      },
    }

    expect(reconcileSaveTargetingBindingRequirementPaths(trait, binding)).toEqual({
      definitionId: 'death-burst',
      save: {
        occupantRequirements: [{ kind: 'willing' }],
      },
    })
  })
})
