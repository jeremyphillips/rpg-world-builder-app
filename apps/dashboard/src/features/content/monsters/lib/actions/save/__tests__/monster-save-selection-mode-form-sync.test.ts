import { describe, expect, it } from 'vitest'

import { buildMonsterSaveSelectionModeValueSyncs } from '../monster-save-selection-mode-form-sync'

describe('buildMonsterSaveSelectionModeValueSyncs', () => {
  const [actionsSync] = buildMonsterSaveSelectionModeValueSyncs().filter(
    (sync) => sync.dependsOn[0] === 'actions',
  )

  it('returns clear paths and a stripped resolution when switching to self mode', () => {
    const values = {
      actions: [
        {
          id: 'breath',
          kind: 'save',
          resolution: {
            selectionMode: 'self',
            target: { kind: 'creature' },
            areaOfEffect: { shape: 'cone', length: 30, width: 5 },
          },
        },
      ],
    }

    const result = actionsSync!.apply(values, ['actions'])
    expect(result).toEqual({
      patch: {
        actions: [
          {
            id: 'breath',
            kind: 'save',
            resolution: {
              selectionMode: 'self',
              areaOfEffect: { shape: 'cone', length: 30, width: 5 },
            },
          },
        ],
      },
      clearPaths: ['actions.0.resolution.target', 'actions.0.resolution.origin'],
    })
  })

  it('drops occupant and area values when returning to targets mode', () => {
    const values = {
      actions: [
        {
          id: 'constrict',
          kind: 'save',
          resolution: {
            selectionMode: 'targets',
            target: { kind: 'creature' },
            areaOfEffect: { shape: 'sphere', radius: 10 },
            occupantRequirements: [{ kind: 'willing' }],
          },
        },
      ],
    }

    const result = actionsSync!.apply(values, ['actions'])
    expect(result).toMatchObject({
      clearPaths: [
        'actions.0.resolution.areaOfEffect',
        'actions.0.resolution.origin',
        'actions.0.resolution.occupantRequirements',
      ],
    })
  })
  it('uses trait scope for Death Burst and leaves ordinary selected targets active', () => {
    const sync = buildMonsterSaveSelectionModeValueSyncs().find(
      (entry) => entry.dependsOn[0] === 'traits',
    )!
    const target = { kind: 'creature' }
    const resolution = { selectionMode: 'targets', target }
    const values = {
      traits: [
        { id: 'ordinary', kind: 'save', resolution },
        { id: 'burst', definitionId: 'death-burst', resolution },
      ],
    }
    expect(sync.apply(values, ['traits'])).toMatchObject({
      patch: {
        traits: [
          values.traits[0],
          {
            definitionId: 'death-burst',
            resolution: { selectionMode: 'self' },
          },
        ],
      },
      clearPaths: ['traits.1.resolution.target', 'traits.1.resolution.origin'],
    })
    expect(resolution.target).toBe(target)
  })
})
