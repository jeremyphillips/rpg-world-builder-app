import { describe, expect, it } from 'vitest'

import type { SaveMechanicalDescriptorNamespace } from '../save-mechanical-descriptor'
import { getSaveMechanicalDescriptor } from '../save-mechanical-descriptor'
import { normalizeSaveResolutionDraft } from '../normalize-save-resolution'
import { resolveEnvelopeSaveCapability } from '../resolve-envelope-save-capability'
import {
  deathBurstResolutionTargetingBinding,
  monsterSaveTargetingBinding,
} from '../save-targeting-binding'

const SAVE_DESCRIPTOR_KEYS = [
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

describe('save mechanical descriptor lookup', () => {
  it('returns area-from-self bindings for death burst and breath families', () => {
    expect(deathBurstResolutionTargetingBinding().areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: 'breath-weapon' }).areaMode).toBe('areaFromSelf')
    expect(monsterSaveTargetingBinding({ familyId: undefined }).areaMode).toBe('segmented')
  })

  it('resolves every shipped descriptor from a direct import', () => {
    for (const key of SAVE_DESCRIPTOR_KEYS) {
      const descriptor = getSaveMechanicalDescriptor(key)
      expect(descriptor, JSON.stringify(key)).toBeDefined()
      expect(Object.isFrozen(descriptor)).toBe(true)
      if (descriptor?.dcModes) expect(Object.isFrozen(descriptor.dcModes)).toBe(true)
    }
  })

  it.each(SAVE_DESCRIPTOR_KEYS)(
    'honors the editing disposition of $namespace $definitionId $familyId',
    (key) => {
      const descriptor = getSaveMechanicalDescriptor(key)
      if (!descriptor) throw new Error('Expected a shipped Save attachment')

      const resolution = {
        selectionMode: 'targets',
        target: { kind: 'creature', count: 1 },
        areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
      }
      if (descriptor.presentation === 'locked-sentence') {
        expect(() => resolveEnvelopeSaveCapability(key)).toThrow(/locked sentence/)
        expect(normalizeSaveResolutionDraft(resolution, key)).toBe(resolution)
        return
      }

      const capability = resolveEnvelopeSaveCapability(key)
      expect(capability.effectsCapability).toBe(descriptor.effects)
      expect(capability.dcModes).toEqual(descriptor.dcModes)
      const normalized = normalizeSaveResolutionDraft(resolution, key)
      if (descriptor.targeting === 'area-from-self') {
        expect(capability.targeting.areaMode).toBe('areaFromSelf')
        expect(normalized).toEqual({
          selectionMode: 'self',
          areaOfEffect: resolution.areaOfEffect,
        })
      } else {
        expect(capability.targeting.areaMode).toBe('segmented')
        expect(normalized).toEqual({
          selectionMode: 'targets',
          target: resolution.target,
        })
      }
    },
  )

  it('keeps family lookup scoped to the owning namespace and definition', () => {
    expect(
      getSaveMechanicalDescriptor({
        namespace: 'creature-trait',
        definitionId: 'save',
        familyId: 'breath-weapon',
      }),
    ).toBeUndefined()
    expect(
      getSaveMechanicalDescriptor({
        namespace: 'monster-action',
        definitionId: 'save:breath-weapon',
        familyId: '',
      }),
    ).toBeUndefined()
  })
})
