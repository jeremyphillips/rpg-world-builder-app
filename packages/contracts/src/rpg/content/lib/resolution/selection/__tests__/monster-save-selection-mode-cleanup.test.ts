import { describe, expect, it } from 'vitest'

import { registerFixedAreaSaveFamily } from '../../envelope-save/fixed-area-save-family'
import {
  inactiveMonsterSaveResolutionClearPaths,
  inactiveMonsterSaveResolutionFields,
  normalizeMonsterSaveResolutionForLifecycle,
  stripInactiveMonsterSaveResolutionBranches,
} from '../monster-save-selection-mode-cleanup'

describe('stripInactiveMonsterSaveResolutionBranches', () => {
  it('drops area and occupant rows in targets mode', () => {
    const resolution = {
      selectionMode: 'targets' as const,
      target: { kind: 'creature' },
      areaOfEffect: { shape: 'sphere', radius: 10 },
      occupantRequirements: [{ kind: 'willing' }],
    }
    expect(stripInactiveMonsterSaveResolutionBranches(resolution)).toEqual({
      selectionMode: 'targets',
      target: { kind: 'creature' },
    })
  })

  it('drops target in self mode while keeping area restrictions', () => {
    const resolution = {
      selectionMode: 'self' as const,
      target: { kind: 'creature' },
      areaOfEffect: { shape: 'cone', length: 30, width: 5 },
      occupantRequirements: [{ kind: 'willing' }],
    }
    expect(stripInactiveMonsterSaveResolutionBranches(resolution)).toEqual({
      selectionMode: 'self',
      areaOfEffect: { shape: 'cone', length: 30, width: 5 },
      occupantRequirements: [{ kind: 'willing' }],
    })
  })
})

describe('normalizeMonsterSaveResolutionForLifecycle', () => {
  it('coerces registered fixed-area families before stripping inactive branches', () => {
    registerFixedAreaSaveFamily('lifecycle-breath-probe')
    const resolution = {
      selectionMode: 'targets' as const,
      target: { kind: 'creature' },
      areaOfEffect: { shape: 'cone', length: 30, width: 5 },
      occupantRequirements: [{ kind: 'willing' }],
    }
    expect(
      normalizeMonsterSaveResolutionForLifecycle(resolution, 'lifecycle-breath-probe'),
    ).toEqual({
      selectionMode: 'self',
      areaOfEffect: { shape: 'cone', length: 30, width: 5 },
      occupantRequirements: [{ kind: 'willing' }],
    })
  })
})

describe('inactive branch path helpers', () => {
  it('includes occupantRequirements only on targets mode clears', () => {
    expect(inactiveMonsterSaveResolutionFields('targets')).toEqual([
      'areaOfEffect',
      'origin',
      'occupantRequirements',
    ])
    expect(inactiveMonsterSaveResolutionClearPaths('self')).toEqual([
      'resolution.target',
      'resolution.origin',
    ])
  })
})
