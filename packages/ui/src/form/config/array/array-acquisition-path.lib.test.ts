import { describe, expect, it } from 'vitest'

import { deriveArrayScopePrefix, resolveArrayAcquisitionPath } from './array-acquisition-path.lib'

describe('array acquisition path scoping', () => {
  it('derives trait-row scope from nested array full names', () => {
    expect(
      deriveArrayScopePrefix(
        'traits.0.resolution.outcomes.0.effects',
        'resolution.outcomes.0.effects',
      ),
    ).toBe('traits.0')
    expect(
      deriveArrayScopePrefix(
        'actions.0.resolution.outcomes.0.effects',
        'resolution.outcomes.0.effects',
      ),
    ).toBe('actions.0')
  })

  it('qualifies row-relative paths without double-prefixing absolute paths', () => {
    const fullName = 'traits.0.resolution.outcomes.0.effects'
    const configName = 'resolution.outcomes.0.effects'
    expect(resolveArrayAcquisitionPath('resolution.effects', fullName, configName)).toBe(
      'traits.0.resolution.effects',
    )
    expect(resolveArrayAcquisitionPath('resolution.outcomes.1.effects', fullName, configName)).toBe(
      'traits.0.resolution.outcomes.1.effects',
    )
    expect(
      resolveArrayAcquisitionPath(
        'actions.0.resolution.effects',
        'actions.0.resolution.outcomes.0.effects',
        'resolution.outcomes.0.effects',
      ),
    ).toBe('actions.0.resolution.effects')
  })
})
