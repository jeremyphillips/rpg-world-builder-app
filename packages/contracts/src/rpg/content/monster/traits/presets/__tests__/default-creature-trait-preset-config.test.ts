import { describe, expect, it } from 'vitest'

import {
  creatureTraitPresetRowNeedsDefaultHydration,
  defaultCreatureTraitPresetConfig,
  TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET,
} from '../default-creature-trait-preset-config'

describe('defaultCreatureTraitPresetConfig', () => {
  it('returns acquisition defaults for configurable presets', () => {
    expect(defaultCreatureTraitPresetConfig('tunneler')).toEqual({
      tunnelDiameterFeet: TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET,
    })
  })

  it('detects sparse stored rows that omitted default-equal fields', () => {
    expect(
      creatureTraitPresetRowNeedsDefaultHydration({ id: 'tunnel', preset: 'tunneler' }, 'tunneler'),
    ).toBe(true)
    expect(
      creatureTraitPresetRowNeedsDefaultHydration(
        { id: 'leap', preset: 'running-leap', runningStartFeet: 15 },
        'running-leap',
      ),
    ).toBe(false)
  })

  it('does not rehydrate optional death-burst resolution after publish without resolution', () => {
    expect(
      creatureTraitPresetRowNeedsDefaultHydration(
        { id: 'burst', preset: 'death-burst' },
        'death-burst',
      ),
    ).toBe(false)
  })
})
