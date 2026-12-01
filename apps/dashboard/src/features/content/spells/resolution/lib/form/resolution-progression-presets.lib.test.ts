import { describe, expect, it } from 'vitest'

import { RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID } from '@rpg/contracts'

import type { ProgressionTrackFormItem } from './resolution-progression-form-schema'
import { progressionTracksAfterReferenceRemoval } from './resolution-progression-presets.lib'

describe('progressionTracksAfterReferenceRemoval', () => {
  it('drops effect-roll tracks for the removed library effect id', () => {
    const effectId = RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID
    const tracks = [
      {
        trackId: 'effect-roll-track',
        kind: 'thresholds',
        referenceSubjectKind: 'effect',
        referenceProperty: 'roll',
        referenceEffectId: effectId,
        entries: [],
      },
      {
        trackId: 'projectile-track',
        kind: 'linear',
        referenceSubjectKind: 'application-pattern',
        referenceProperty: 'projectile-count',
        incrementKind: 'count',
        incrementCount: 1,
      },
    ] satisfies ProgressionTrackFormItem[]

    const nextTracks = progressionTracksAfterReferenceRemoval(tracks, {
      subject: { kind: 'effect', effectId },
      property: 'roll',
    })

    expect(nextTracks).toHaveLength(1)
    expect(nextTracks[0]?.trackId).toBe('projectile-track')
  })
})
