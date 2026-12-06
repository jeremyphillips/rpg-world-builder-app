import { monsterActionDraftSchema, savingThrowResolutionDraftSchema } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

const DAMAGE_BREATH_PRESET_IDS = [
  'fire-breath',
  'lightning-breath',
  'acid-breath',
  'cold-breath',
  'poison-breath',
  'steam-breath',
] as const

const CONDITION_BREATH_PRESET_IDS = [
  'blinding-breath',
  'petrifying-breath',
  'sleep-breath',
  'paralyzing-breath',
] as const

import { monsterFormTestValues } from '../../../form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../form/monster-form-values'
import { normalizeMonsterFormValues } from '../../../form/normalize-monster-form-values'
import { createMonsterActionFromAcquisition } from '../../acquisition/monster-action-acquisition'
import type { MonsterActionDraftRow } from '../../draft/monster-action-presets'

function storedAction(action: MonsterActionDraftRow) {
  const values = monsterFormTestValues({
    name: 'Save round trip',
    actions: [action] as MonsterFormValues['actions'],
  })
  const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
  const actions = normalized.actions as unknown[]
  return monsterActionDraftSchema.parse(actions[0])
}

describe('monster save action round trip', () => {
  it('keeps cold breath resolution when only the frost display name changes', () => {
    const created = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'cold-breath',
    })
    const renamed = { ...created, name: 'Frost Breath' }
    const loaded = storedAction(created)
    const edited = storedAction(renamed)
    expect(edited.kind).toBe('save')
    if (edited.kind !== 'save' || loaded.kind !== 'save') return
    expect(edited.name).toBe('Frost Breath')
    expect(edited.recognizedPresetId).toBe('cold-breath')
    expect(edited.resolution).toEqual(loaded.resolution)
  })

  it('isolates two acquisitions from the same breath preset after round trip', () => {
    const first = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    const second = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    const firstStored = storedAction(first)
    const secondStored = storedAction(second)
    if (firstStored.kind !== 'save' || secondStored.kind !== 'save') {
      throw new Error('expected save rows')
    }
    const firstResolution = firstStored.resolution
    if (!firstResolution) throw new Error('missing resolution')
    const mutatedEffects = firstResolution.effects.map((effect) =>
      effect.kind === 'damage' ? { ...effect, damageType: 'psychic' as const } : effect,
    )
    const mutatedStored = storedAction({
      ...(firstStored as MonsterActionDraftRow),
      kind: 'save',
      resolution: savingThrowResolutionDraftSchema.parse({
        ...firstResolution,
        effects: mutatedEffects,
      }),
    })
    if (mutatedStored.kind !== 'save') throw new Error('expected save row')
    expect(secondStored.resolution).toEqual(firstResolution)
    expect(mutatedStored.resolution).not.toEqual(secondStored.resolution)
  })

  it.each(DAMAGE_BREATH_PRESET_IDS.map((presetId) => [presetId] as const))(
    'round-trips acquired %s damage preset without dropping resolution',
    (presetId) => {
      const created = createMonsterActionFromAcquisition({
        type: 'family',
        definitionId: 'save',
        familyId: 'breath-weapon',
        generic: false,
        presetId,
      })
      const loaded = storedAction(created)
      if (loaded.kind !== 'save' || created.kind !== 'save') {
        throw new Error('expected save action')
      }
      expect(loaded.resolution).toEqual(created.resolution)
    },
  )

  it.each(CONDITION_BREATH_PRESET_IDS.map((presetId) => [presetId] as const))(
    'round-trips acquired %s condition preset without dropping repeat-save structure',
    (presetId) => {
      const created = createMonsterActionFromAcquisition({
        type: 'family',
        definitionId: 'save',
        familyId: 'breath-weapon',
        generic: false,
        presetId,
      })
      const loaded = storedAction(created)
      if (loaded.kind !== 'save' || created.kind !== 'save') {
        throw new Error('expected save action')
      }
      const failedBefore = created.resolution?.outcomes?.find((row) => row.result === 'failed-save')
      const failedAfter = loaded.resolution?.outcomes?.find((row) => row.result === 'failed-save')
      expect(failedAfter).toEqual(failedBefore)
      expect(loaded.resolution?.method).toEqual(created.resolution?.method)
      expect(loaded.resolution?.areaOfEffect).toEqual(created.resolution?.areaOfEffect)
      if (presetId === 'sleep-breath') {
        expect(loaded.description).toContain('wake the target')
      }
    },
  )

  it('changes only the damage type that was edited', () => {
    const created = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    if (created.kind !== 'save') throw new Error('expected save action')
    const resolution = created.resolution
    if (!resolution) throw new Error('Breath preset is missing a resolution')
    const effects = resolution.effects.map((effect, index) =>
      index === 0 && effect.kind === 'damage' ? { ...effect, damageType: 'cold' } : effect,
    )
    const edited = storedAction({ ...created, resolution: { ...resolution, effects } })
    const original = storedAction(created)
    if (edited.kind !== 'save' || original.kind !== 'save') return
    expect(edited.resolution?.effects[0]).toMatchObject({ damageType: 'cold' })
    expect(edited.resolution?.effects.slice(1)).toEqual(original.resolution?.effects.slice(1))
    expect(edited.resolution?.outcomes).toEqual(original.resolution?.outcomes)
  })
})
