import { describe, expect, it } from 'vitest'

import { buildSaveSelectionModeValueSync } from '../../../../../lib/forms/mechanics/save-authoring/save-selection-mode-form-sync'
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
  it.each(['actions', 'bonusActions', 'legendaryActions', 'traits'] as const)(
    'uses only the current row path after reorder and removal in %s',
    (collection) => {
      const sync = buildMonsterSaveSelectionModeValueSyncs().find(
        (entry) => entry.dependsOn[0] === collection,
      )!
      const neighbor = { id: 'note', kind: 'custom', name: 'Unrelated' }
      const save = {
        id: 'save',
        kind: 'save',
        resolution: {
          selectionMode: 'targets',
          target: { kind: 'creature' },
          areaOfEffect: { shape: 'emanation' },
          origin: { distance: 10 },
          occupantRequirements: [{ kind: 'willing' }],
        },
      }
      const path = collection === 'legendaryActions' ? 'legendaryActions.actions' : collection
      const collectionValues = (rows: unknown[]) => ({
        [collection]:
          collection === 'legendaryActions' ? { uses: { normal: 3 }, actions: rows } : rows,
      })

      for (const [index, rows] of [
        [1, [neighbor, save]],
        [0, [save, neighbor]],
      ] as const) {
        expect(sync.apply(collectionValues([...rows]), [collection])).toMatchObject({
          clearPaths: [
            `${path}.${index}.resolution.areaOfEffect`,
            `${path}.${index}.resolution.origin`,
            `${path}.${index}.resolution.occupantRequirements`,
          ],
        })
      }
      expect(sync.apply(collectionValues([neighbor]), [collection])).toBeUndefined()
      expect(sync.apply(collectionValues([save]), ['name'])).toBeUndefined()
    },
  )

  it('does not register envelope Save synchronization for reactions', () => {
    expect(
      buildMonsterSaveSelectionModeValueSyncs().flatMap((sync) => sync.dependsOn),
    ).not.toContain('reactions')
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
  it('clears only the relocated legendary Save branch and preserves block metadata', () => {
    const sync = buildMonsterSaveSelectionModeValueSyncs().find(
      (entry) => entry.dependsOn[0] === 'legendaryActions',
    )!
    const custom = { id: 'custom', kind: 'custom', description: 'Independent action.' }
    const save = {
      id: 'save',
      kind: 'save',
      resolution: { selectionMode: 'self', target: { kind: 'creature' } },
    }
    const uses = { normal: 3 }
    const result = sync.apply({ legendaryActions: { uses, actions: [custom, save] } }, [
      'legendaryActions',
    ])
    expect(result).toEqual({
      patch: {
        legendaryActions: {
          uses,
          actions: [
            custom,
            {
              ...save,
              resolution: { selectionMode: 'self' },
            },
          ],
        },
      },
      clearPaths: [
        'legendaryActions.actions.1.resolution.target',
        'legendaryActions.actions.1.resolution.origin',
      ],
    })
  })
  it('reconciles active requirement rows for portable creature Saves without clearing fields', () => {
    const sync = buildSaveSelectionModeValueSync('traits', 'creature-trait')
    const trait = {
      id: 'warning-roar',
      kind: 'save',
      resolution: {
        selectionMode: 'targets',
        target: {
          kind: 'creature',
          requirements: [{ kind: 'condition', presence: 'has', ids: ['charmed'], willing: true }],
        },
      },
    }
    expect(sync.apply({ traits: [trait] }, ['traits'])).toEqual({
      patch: {
        traits: [
          {
            ...trait,
            resolution: {
              selectionMode: 'targets',
              target: {
                kind: 'creature',
                requirements: [{ kind: 'any-of', willing: true, conditionIds: ['charmed'] }],
              },
            },
          },
        ],
      },
      clearPaths: [],
    })
  })
})
